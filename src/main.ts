import { Menu, Notice, Plugin, type Editor, type EventRef } from "obsidian";
import {
  getActiveCanvasView,
  getCanvasBasename,
  getSelectedCanvasNodes,
} from "./canvas/canvas-detection";
import { copyNodes } from "./canvas/node-actions";
import { extractNodeContent } from "./canvas/node-content";
import {
  readTextFromClipboardOnDemand,
  writeTextToClipboard,
} from "./clipboard/clipboard-service";
import type { CopyFormat } from "./clipboard/clipboard-types";
import { formatMultipleNodes } from "./clipboard/copy-formats";
import { HistoryManager } from "./clipboard/history-manager";
import type { ClipboardHistoryStore } from "./clipboard/history-types";
import type { ConnectorStoreData } from "./connectors/connector-types";
import { ConnectorRouteManager } from "./connectors/route-manager";
import {
  type CustomPresetRecord,
  normalizeCustomPresets,
} from "./formatting/format-presets";
import {
  buildNodeEmbedWikilink,
  isAdvancedCanvasIntegrationActive,
} from "./integrations/advanced-canvas";
import {
  type CanvasStashSettings,
  DEFAULT_SETTINGS,
  mergeSettings,
} from "./settings/settings";
import { SnippetManager } from "./snippets/snippet-manager";
import {
  deriveSnippetName,
  normalizeSnippetStore,
} from "./snippets/snippet-storage";
import type { Snippet, SnippetStoreData } from "./snippets/snippet-types";
import {
  expandTemplate,
  templateUsesClipboard,
} from "./templates/template-engine";
import { TemplateManager } from "./templates/template-manager";
import type {
  TemplateRecord,
  TemplateStoreData,
} from "./templates/template-types";
import type { CanvasNodeLike } from "./types";
import {
  ClipboardManagerView,
  VIEW_TYPE_CLIPBOARD,
} from "./ui/clipboard-view";
import { ConnectorPlusModal } from "./ui/connector-modal";
import { FormattingModal } from "./ui/formatting-modal";
import { CanvasStashSettingTab } from "./ui/settings-tab";
import { SnippetModal } from "./ui/snippet-modal";
import {
  SnippetSidebarView,
  VIEW_TYPE_SNIPPETS,
} from "./ui/snippet-view";
import { TemplateModal } from "./ui/template-modal";
import {
  TemplateSidebarView,
  VIEW_TYPE_TEMPLATES,
} from "./ui/template-view";

interface PersistedPluginData extends Partial<CanvasStashSettings> {
  snippetsData?: SnippetStoreData;
  historyData?: ClipboardHistoryStore;
  customPresets?: CustomPresetRecord[];
  templatesData?: TemplateStoreData;
  connectorRoutesData?: ConnectorStoreData;
}

export default class CanvasStashPlugin extends Plugin {
  settings: CanvasStashSettings = { ...DEFAULT_SETTINGS };
  snippetManager!: SnippetManager;
  historyManager!: HistoryManager;
  templateManager!: TemplateManager;
  routeManager!: ConnectorRouteManager;
  customPresets: CustomPresetRecord[] = [];

  async onload(): Promise<void> {
    const rawData = (await this.loadData()) as PersistedPluginData | null;
    this.settings = mergeSettings(rawData);
    this.customPresets = normalizeCustomPresets(rawData?.customPresets);

    const initialSnippets = normalizeSnippetStore(rawData?.snippetsData);
    this.snippetManager = new SnippetManager(initialSnippets, async () => {
      await this.persistAll();
    });

    this.historyManager = new HistoryManager(
      rawData?.historyData,
      () => ({
        enabled: this.settings.historyEnabled,
        maxEntries: this.settings.maxHistoryEntries,
        ignoreDuplicates: this.settings.ignoreDuplicateHistory,
        excludeSensitive: this.settings.excludeSensitiveContent,
      }),
      async () => {
        await this.persistAll();
      }
    );

    this.templateManager = new TemplateManager(rawData?.templatesData, async () => {
      await this.persistAll();
    });

    this.routeManager = new ConnectorRouteManager(rawData?.connectorRoutesData, async () => {
      await this.persistAll();
    });

    this.registerView(
      VIEW_TYPE_SNIPPETS,
      (leaf) => new SnippetSidebarView(leaf, this)
    );
    this.registerView(
      VIEW_TYPE_CLIPBOARD,
      (leaf) => new ClipboardManagerView(leaf, this)
    );
    this.registerView(
      VIEW_TYPE_TEMPLATES,
      (leaf) => new TemplateSidebarView(leaf, this)
    );

    this.addRibbonIcon("clipboard-list", "Open Clipboard Manager", () => {
      void this.activateView(VIEW_TYPE_CLIPBOARD);
    });
    this.addRibbonIcon("bookmark", "Open Smart Snippets", () => {
      void this.activateView(VIEW_TYPE_SNIPPETS);
    });
    this.addRibbonIcon("layout-template", "Open Templates", () => {
      void this.activateView(VIEW_TYPE_TEMPLATES);
    });

    this.registerCommands();
    this.registerCanvasMenus();
    this.addSettingTab(new CanvasStashSettingTab(this.app, this));
  }

  async saveSettings(): Promise<void> {
    await this.persistAll();
  }

  async addCustomPreset(preset: CustomPresetRecord): Promise<void> {
    this.customPresets.push(preset);
    await this.persistAll();
  }

  private async persistAll(): Promise<void> {
    const payload: PersistedPluginData = {
      ...this.settings,
      snippetsData: this.snippetManager.getData(),
      historyData: this.historyManager.getData(),
      customPresets: this.customPresets,
      templatesData: this.templateManager.getData(),
      connectorRoutesData: this.routeManager.getData(),
    };
    await this.saveData(payload);
  }

  async activateView(viewType: string): Promise<void> {
    const { workspace } = this.app;
    const existing = workspace.getLeavesOfType(viewType);
    if (existing.length > 0) {
      await workspace.revealLeaf(existing[0]);
      return;
    }

    const leaf = workspace.getRightLeaf(false);
    if (!leaf) return;

    await leaf.setViewState({ type: viewType, active: true });
    await workspace.revealLeaf(leaf);
  }

  async activateSnippetView(): Promise<void> {
    await this.activateView(VIEW_TYPE_SNIPPETS);
  }

  openConnectorPlus(canvasPath: string, edgeId: string): void {
    new ConnectorPlusModal(this.app, this, { canvasPath, edgeId }).open();
  }

  async expandTemplateNow(tpl: TemplateRecord): Promise<string> {
    const activeView = getActiveCanvasView(this.app);
    const activeFile = this.app.workspace.getActiveFile();
    const title = getCanvasBasename(activeView) ?? activeFile?.basename ?? "";

    let selection = "";
    if (activeView) {
      const nodes = getSelectedCanvasNodes(activeView);
      if (nodes.length > 0) {
        const extracted = nodes.map((n) => extractNodeContent(n, title || undefined));
        selection = formatMultipleNodes(extracted, "markdown", this.settings.multiCardSeparator);
      }
    }

    const clipboard = templateUsesClipboard(tpl.content)
      ? await readTextFromClipboardOnDemand()
      : "";

    return expandTemplate(tpl.content, { title, selection, clipboard });
  }

  async insertTemplateIntoActiveCanvas(tpl: TemplateRecord): Promise<void> {
    const expanded = await this.expandTemplateNow(tpl);
    await this.insertTextIntoActiveCanvas(expanded, tpl.name, "template");
  }

  async insertSnippetIntoActiveCanvas(snippet: Snippet): Promise<void> {
    await this.insertTextIntoActiveCanvas(snippet.content, snippet.name, "snippet");
  }

  private async insertTextIntoActiveCanvas(
    text: string,
    label: string,
    kind: "snippet" | "template"
  ): Promise<void> {
    const view = getActiveCanvasView(this.app);
    const canvas = view?.canvas;

    if (!view || !canvas) {
      const res = await writeTextToClipboard(text);
      if (res.ok) {
        await this.historyManager.record(text, kind === "snippet" ? "snippet" : "text", "snippet", label);
        new Notice(`No active Canvas — copied "${label}" to clipboard.`);
      }
      return;
    }

    if (canvas.readonly) {
      const res = await writeTextToClipboard(text);
      if (res.ok) {
        await this.historyManager.record(text, kind === "snippet" ? "snippet" : "text", "snippet", label);
        new Notice(`Canvas is read-only — copied "${label}" to clipboard.`);
      }
      return;
    }

    if (typeof canvas.createTextNode === "function") {
      try {
        const pos = {
          x: typeof canvas.x === "number" ? canvas.x : 0,
          y: typeof canvas.y === "number" ? canvas.y : 0,
        };
        canvas.createTextNode({
          pos,
          size: { width: 320, height: 180 },
          text,
          save: true,
          focus: false,
        });
        canvas.requestSave?.();
        new Notice(`Inserted ${kind} "${label}" into Canvas.`);
        return;
      } catch {
        // Fall back safely to clipboard copy if Canvas internals changed.
      }
    }

    const res = await writeTextToClipboard(text);
    if (res.ok) {
      await this.historyManager.record(text, kind === "snippet" ? "snippet" : "text", "snippet", label);
      new Notice(`Copied "${label}" to clipboard (direct insert unavailable).`);
    } else {
      new Notice(`Could not insert or copy ${kind}: ${res.error ?? "unknown error"}`);
    }
  }

  openFormattingModal(initialText = "", onApplyToEditor?: (text: string) => void): void {
    new FormattingModal(this.app, this, { initialText, onApplyToEditor }).open();
  }

  openSaveSnippetModal(
    target: CanvasNodeLike | CanvasNodeLike[],
    canvasBasename?: string
  ): void {
    const nodes = Array.isArray(target) ? target : [target];
    const extracted = nodes.map((node) => extractNodeContent(node, canvasBasename));
    const content = formatMultipleNodes(
      extracted,
      "markdown",
      this.settings.multiCardSeparator
    );

    if (!content.trim()) {
      new Notice("No content found in the selected card to save as a snippet.");
      return;
    }

    new SnippetModal(this.app, {
      title: nodes.length > 1 ? "Save Selected Cards as Snippet" : "Save Card as Snippet",
      initial: {
        name: deriveSnippetName(content),
        content,
        format: extracted.length === 1 && extracted[0].type === "link" ? "url" : "markdown",
      },
      categories: this.snippetManager.getCategories(),
      onSave: async (input) => {
        await this.snippetManager.create(input);
        new Notice("Saved as snippet.");
      },
    }).open();
  }

  openSaveTemplateModal(
    target: CanvasNodeLike | CanvasNodeLike[],
    canvasBasename?: string
  ): void {
    const nodes = Array.isArray(target) ? target : [target];
    const extracted = nodes.map((node) => extractNodeContent(node, canvasBasename));
    const content = formatMultipleNodes(
      extracted,
      "markdown",
      this.settings.multiCardSeparator
    );

    if (!content.trim()) {
      new Notice("No content found in the selected card to save as a template.");
      return;
    }

    new TemplateModal(this.app, {
      title: "Save Card as Template",
      initial: {
        name: deriveSnippetName(content),
        content,
        category: "General",
      },
      onSave: async (input) => {
        await this.templateManager.create(input);
        new Notice("Saved as template.");
      },
    }).open();
  }

  private async copyEmbedWikilinks(
    target: CanvasNodeLike | CanvasNodeLike[],
    canvasBasename?: string
  ): Promise<void> {
    const nodes = Array.isArray(target) ? target : [target];
    const links = nodes
      .map((node) => buildNodeEmbedWikilink(canvasBasename, node))
      .filter((link) => link.length > 0);

    if (links.length === 0) {
      new Notice("No embed wikilink available for the selected node(s).");
      return;
    }

    const text = links.join("\n");
    const res = await writeTextToClipboard(text);
    if (res.ok) {
      await this.historyManager.record(text, "wikilink", "canvas", "Embed wikilink");
      if (this.settings.showNotices) {
        new Notice(
          links.length === 1
            ? "Copied node embed wikilink."
            : `Copied ${links.length} node embed wikilinks.`
        );
      }
    } else {
      new Notice(`Copy failed: ${res.error ?? "unknown error"}`);
    }
  }

  private async runCopy(
    target: CanvasNodeLike | CanvasNodeLike[],
    format: CopyFormat,
    canvasBasename?: string
  ): Promise<void> {
    await copyNodes(
      target,
      format,
      this.settings,
      canvasBasename,
      async (text, copiedFormat, count) => {
        const label =
          count > 1 ? `${count} cards (${copiedFormat})` : deriveSnippetName(text);
        await this.historyManager.record(text, copiedFormat, "canvas", label);
      }
    );
  }

  private registerCommands(): void {
    this.registerCopyCommand("copy-card-default", "Copy selected card (default format)", () => this.settings.defaultCopyFormat);
    this.registerCopyCommand("copy-card-markdown", "Copy selected card as Markdown", () => "markdown");
    this.registerCopyCommand("copy-card-plain", "Copy selected card as plain text", () => "plain");
    this.registerCopyCommand("copy-card-title", "Copy selected card title", () => "title");
    this.registerCopyCommand("copy-card-body", "Copy selected card body", () => "body");
    this.registerCopyCommand("copy-card-url", "Copy selected card URL", () => "url");
    this.registerCopyCommand("copy-card-wikilink", "Copy selected card wikilink", () => "wikilink");

    this.addCommand({
      id: "copy-node-embed-wikilink",
      name: "Copy node embed wikilink (Advanced Canvas)",
      checkCallback: (checking: boolean) => {
        if (!isAdvancedCanvasIntegrationActive(this.app, this.settings.enableAdvancedCanvasIntegration)) {
          return false;
        }
        const view = getActiveCanvasView(this.app);
        if (!view) return false;
        const nodes = getSelectedCanvasNodes(view);
        if (nodes.length === 0) return false;

        if (!checking) {
          void this.copyEmbedWikilinks(nodes, getCanvasBasename(view));
        }
        return true;
      },
    });

    this.addCommand({
      id: "open-connector-plus",
      name: "Open Canvas Connector+",
      callback: () => {
        const view = getActiveCanvasView(this.app);
        const canvasPath = view?.file?.path ?? "scratch.canvas";
        this.openConnectorPlus(canvasPath, "preview-edge");
      },
    });

    this.addCommand({
      id: "open-clipboard-manager",
      name: "Open Clipboard Manager",
      callback: () => {
        void this.activateView(VIEW_TYPE_CLIPBOARD);
      },
    });

    this.addCommand({
      id: "open-snippets",
      name: "Open Smart Snippets",
      callback: () => {
        void this.activateView(VIEW_TYPE_SNIPPETS);
      },
    });

    this.addCommand({
      id: "open-templates",
      name: "Open Templates",
      callback: () => {
        void this.activateView(VIEW_TYPE_TEMPLATES);
      },
    });

    this.addCommand({
      id: "open-formatting-toolkit",
      name: "Open Formatting Toolkit",
      callback: () => {
        this.openFormattingModal("");
      },
    });

    this.addCommand({
      id: "format-selected-card",
      name: "Format and copy selected card",
      checkCallback: (checking: boolean) => {
        const view = getActiveCanvasView(this.app);
        if (!view) return false;
        const nodes = getSelectedCanvasNodes(view);
        if (nodes.length === 0) return false;

        if (!checking) {
          const extracted = nodes.map((n) => extractNodeContent(n, getCanvasBasename(view)));
          const content = formatMultipleNodes(extracted, "markdown", this.settings.multiCardSeparator);
          this.openFormattingModal(content);
        }
        return true;
      },
    });

    this.addCommand({
      id: "format-selected-text",
      name: "Format selected text",
      editorCallback: (editor: Editor) => {
        const selection = editor.getSelection();
        this.openFormattingModal(selection, (formatted) => {
          editor.replaceSelection(formatted);
        });
      },
    });

    this.addCommand({
      id: "copy-previous-clipboard-item",
      name: "Copy previous clipboard item",
      callback: async () => {
        const previous = this.historyManager.getPrevious();
        if (!previous) {
          new Notice("No clipboard history items available.");
          return;
        }
        const res = await writeTextToClipboard(previous.content);
        if (res.ok) {
          new Notice(`Copied previous item: "${previous.label ?? deriveSnippetName(previous.content)}".`);
        } else {
          new Notice(`Copy failed: ${res.error ?? "unknown error"}`);
        }
      },
    });

    this.addCommand({
      id: "save-card-as-snippet",
      name: "Save selected card as snippet",
      checkCallback: (checking: boolean) => {
        const view = getActiveCanvasView(this.app);
        if (!view) return false;
        const nodes = getSelectedCanvasNodes(view);
        if (nodes.length === 0) return false;

        if (!checking) {
          this.openSaveSnippetModal(nodes, getCanvasBasename(view));
        }
        return true;
      },
    });

    this.addCommand({
      id: "save-card-as-template",
      name: "Save selected card as template",
      checkCallback: (checking: boolean) => {
        const view = getActiveCanvasView(this.app);
        if (!view) return false;
        const nodes = getSelectedCanvasNodes(view);
        if (nodes.length === 0) return false;

        if (!checking) {
          this.openSaveTemplateModal(nodes, getCanvasBasename(view));
        }
        return true;
      },
    });

    this.addCommand({
      id: "save-selection-as-snippet",
      name: "Save selected text as snippet",
      editorCallback: (editor: Editor) => {
        const selection = editor.getSelection();
        if (!selection || !selection.trim()) {
          new Notice("Select text first to save as a snippet.");
          return;
        }
        new SnippetModal(this.app, {
          title: "Save Selection as Snippet",
          initial: {
            name: deriveSnippetName(selection),
            content: selection,
            format: "markdown",
          },
          categories: this.snippetManager.getCategories(),
          onSave: async (input) => {
            await this.snippetManager.create(input);
            new Notice("Saved selection as snippet.");
          },
        }).open();
      },
    });
  }

  private registerCopyCommand(
    id: string,
    name: string,
    getFormat: () => CopyFormat
  ): void {
    this.addCommand({
      id,
      name,
      checkCallback: (checking: boolean) => {
        const view = getActiveCanvasView(this.app);
        if (!view) return false;

        const nodes = getSelectedCanvasNodes(view);
        if (nodes.length === 0) return false;

        if (!checking) {
          void this.runCopy(nodes, getFormat(), getCanvasBasename(view));
        }
        return true;
      },
    });
  }

  private registerCanvasMenus(): void {
    const workspace = this.app.workspace as unknown as {
      on: (name: string, callback: (...args: unknown[]) => void) => EventRef;
    };

    this.registerEvent(
      workspace.on("canvas:node-menu", (menuArg: unknown, nodeArg: unknown) => {
        if (!this.settings.showContextMenu) return;
        const menu = menuArg as Menu;
        const node = nodeArg as CanvasNodeLike;
        if (!(menu instanceof Menu) || !node) return;

        const canvasBasename = getCanvasBasename(getActiveCanvasView(this.app));
        this.addCopyMenuItems(menu, node, canvasBasename, false);
      })
    );

    this.registerEvent(
      workspace.on("canvas:selection-menu", (menuArg: unknown) => {
        if (!this.settings.showContextMenu) return;
        const menu = menuArg as Menu;
        if (!(menu instanceof Menu)) return;

        const view = getActiveCanvasView(this.app);
        const nodes = getSelectedCanvasNodes(view);
        if (nodes.length === 0) return;

        this.addCopyMenuItems(menu, nodes, getCanvasBasename(view), nodes.length > 1);
      })
    );

    this.registerEvent(
      workspace.on("canvas:edge-menu", (menuArg: unknown, edgeArg: unknown) => {
        if (!this.settings.showContextMenu) return;
        const menu = menuArg as Menu;
        if (!(menu instanceof Menu)) return;

        const view = getActiveCanvasView(this.app);
        const canvasPath = view?.file?.path;
        const edge = edgeArg as { id?: string } | null;
        const edgeId = typeof edge?.id === "string" ? edge.id : "";
        if (!canvasPath || !edgeId) return;

        menu.addSeparator();
        menu.addItem((item) =>
          item
            .setTitle("Configure connector route...")
            .setIcon("spline")
            .onClick(() => {
              this.openConnectorPlus(canvasPath, edgeId);
            })
        );
      })
    );
  }

  private addCopyMenuItems(
    menu: Menu,
    target: CanvasNodeLike | CanvasNodeLike[],
    canvasBasename: string | undefined,
    isMulti: boolean
  ): void {
    const suffix = isMulti ? " (selected)" : "";

    menu.addSeparator();

    menu.addItem((item) =>
      item
        .setTitle(`Copy as Markdown${suffix}`)
        .setIcon("copy")
        .onClick(() => {
          void this.runCopy(target, "markdown", canvasBasename);
        })
    );

    menu.addItem((item) =>
      item
        .setTitle(`Copy as plain text${suffix}`)
        .setIcon("file-text")
        .onClick(() => {
          void this.runCopy(target, "plain", canvasBasename);
        })
    );

    menu.addItem((item) =>
      item
        .setTitle(`Copy title${suffix}`)
        .setIcon("heading")
        .onClick(() => {
          void this.runCopy(target, "title", canvasBasename);
        })
    );

    menu.addItem((item) =>
      item
        .setTitle(`Copy body${suffix}`)
        .setIcon("align-left")
        .onClick(() => {
          void this.runCopy(target, "body", canvasBasename);
        })
    );

    menu.addItem((item) =>
      item
        .setTitle(`Copy URL${suffix}`)
        .setIcon("link")
        .onClick(() => {
          void this.runCopy(target, "url", canvasBasename);
        })
    );

    menu.addItem((item) =>
      item
        .setTitle(`Copy wikilink${suffix}`)
        .setIcon("link-2")
        .onClick(() => {
          void this.runCopy(target, "wikilink", canvasBasename);
        })
    );

    if (isAdvancedCanvasIntegrationActive(this.app, this.settings.enableAdvancedCanvasIntegration)) {
      menu.addItem((item) =>
        item
          .setTitle(`Copy embed wikilink${suffix}`)
          .setIcon("file-symlink")
          .onClick(() => {
            void this.copyEmbedWikilinks(target, canvasBasename);
          })
      );
    }

    menu.addItem((item) =>
      item
        .setTitle(`Format & copy...${suffix}`)
        .setIcon("wand-2")
        .onClick(() => {
          const nodes = Array.isArray(target) ? target : [target];
          const extracted = nodes.map((n) => extractNodeContent(n, canvasBasename));
          const content = formatMultipleNodes(extracted, "markdown", this.settings.multiCardSeparator);
          this.openFormattingModal(content);
        })
    );

    menu.addItem((item) =>
      item
        .setTitle(`Save as snippet${suffix}`)
        .setIcon("bookmark-plus")
        .onClick(() => {
          this.openSaveSnippetModal(target, canvasBasename);
        })
    );

    menu.addItem((item) =>
      item
        .setTitle(`Save as template${suffix}`)
        .setIcon("layout-template")
        .onClick(() => {
          this.openSaveTemplateModal(target, canvasBasename);
        })
    );
  }
}
