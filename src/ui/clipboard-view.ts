import { ItemView, Notice, WorkspaceLeaf, setIcon } from "obsidian";
import { writeTextToClipboard } from "../clipboard/clipboard-service";
import type { ClipboardHistoryItem } from "../clipboard/history-types";
import type CanvasStashPlugin from "../main";
import { deriveSnippetName } from "../snippets/snippet-storage";
import type { Snippet } from "../snippets/snippet-types";
import { SnippetModal } from "./snippet-modal";

export const VIEW_TYPE_CLIPBOARD = "canvas-stash-clipboard";

type ClipboardTab = "history" | "snippets" | "favorites";

export class ClipboardManagerView extends ItemView {
  private readonly plugin: CanvasStashPlugin;
  private activeTab: ClipboardTab = "history";
  private searchText = "";
  private pinnedOnly = false;
  private unsubscribeHistory?: () => void;
  private unsubscribeSnippets?: () => void;
  private listEl?: HTMLElement;
  private tabButtons = new Map<ClipboardTab, HTMLButtonElement>();
  private historyToolbarEl?: HTMLElement;

  constructor(leaf: WorkspaceLeaf, plugin: CanvasStashPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return VIEW_TYPE_CLIPBOARD;
  }

  getDisplayText(): string {
    return "Clipboard Manager";
  }

  getIcon(): string {
    return "clipboard-list";
  }

  async onOpen(): Promise<void> {
    this.unsubscribeHistory = this.plugin.historyManager.onChange(() => {
      if (this.activeTab === "history") {
        this.renderList();
      }
    });
    this.unsubscribeSnippets = this.plugin.snippetManager.onChange(() => {
      if (this.activeTab === "snippets" || this.activeTab === "favorites") {
        this.renderList();
      }
    });

    this.renderShell();
    this.renderList();
  }

  async onClose(): Promise<void> {
    this.unsubscribeHistory?.();
    this.unsubscribeSnippets?.();
    this.unsubscribeHistory = undefined;
    this.unsubscribeSnippets = undefined;
  }

  private renderShell(): void {
    const container = this.containerEl.children[1] as HTMLElement;
    container.empty();
    container.addClass("canvas-stash-sidebar");

    const header = container.createDiv({ cls: "canvas-stash-header" });
    header.createEl("h4", { text: "Clipboard Manager" });

    const headerActions = header.createDiv({ cls: "canvas-stash-header-actions" });
    const openSnippetsBtn = headerActions.createEl("button", {
      cls: "canvas-stash-icon-btn",
      attr: { "aria-label": "Open Smart Snippets view", title: "Open full Snippets view" },
    });
    setIcon(openSnippetsBtn, "bookmark");
    openSnippetsBtn.addEventListener("click", () => {
      void this.plugin.activateSnippetView();
    });

    const tabs = container.createDiv({ cls: "canvas-stash-tabs" });
    this.tabButtons.clear();
    const tabDefs: Array<{ id: ClipboardTab; label: string }> = [
      { id: "history", label: "History" },
      { id: "snippets", label: "Snippets" },
      { id: "favorites", label: "Favourites" },
    ];
    for (const def of tabDefs) {
      const btn = tabs.createEl("button", {
        cls: "canvas-stash-tab-btn",
        text: def.label,
      });
      if (this.activeTab === def.id) btn.addClass("is-active");
      btn.addEventListener("click", () => {
        this.activeTab = def.id;
        for (const [key, button] of this.tabButtons.entries()) {
          button.toggleClass("is-active", key === this.activeTab);
        }
        if (this.historyToolbarEl) {
          this.historyToolbarEl.style.display =
            this.activeTab === "history" ? "flex" : "none";
        }
        this.renderList();
      });
      this.tabButtons.set(def.id, btn);
    }

    const searchInput = container.createEl("input", {
      type: "search",
      cls: "canvas-stash-search",
      attr: { placeholder: "Search history, snippets..." },
    });
    searchInput.value = this.searchText;
    searchInput.addEventListener("input", () => {
      this.searchText = searchInput.value;
      this.renderList();
    });

    this.historyToolbarEl = container.createDiv({ cls: "canvas-stash-filter-row" });
    this.historyToolbarEl.style.display =
      this.activeTab === "history" ? "flex" : "none";

    const pinFilterBtn = this.historyToolbarEl.createEl("button", {
      cls: "canvas-stash-action-btn",
      text: "Pinned only",
    });
    if (this.pinnedOnly) pinFilterBtn.addClass("is-active");
    pinFilterBtn.addEventListener("click", () => {
      this.pinnedOnly = !this.pinnedOnly;
      pinFilterBtn.toggleClass("is-active", this.pinnedOnly);
      this.renderList();
    });

    const exportBtn = this.historyToolbarEl.createEl("button", {
      cls: "canvas-stash-action-btn",
      text: "Export JSON",
    });
    exportBtn.addEventListener("click", () => {
      void (async () => {
        const json = this.plugin.historyManager.exportToJson();
        const res = await writeTextToClipboard(json);
        new Notice(
          res.ok
            ? "Clipboard history JSON copied to clipboard."
            : `Export failed: ${res.error ?? "unknown error"}`
        );
      })();
    });

    const clearBtn = this.historyToolbarEl.createEl("button", {
      cls: "canvas-stash-action-btn",
      text: "Clear unpinned",
    });
    clearBtn.addEventListener("click", () => {
      void (async () => {
        await this.plugin.historyManager.clear(true);
        new Notice("Cleared unpinned clipboard history.");
      })();
    });

    this.listEl = container.createDiv({ cls: "canvas-stash-snippet-list" });
  }

  private renderList(): void {
    const listEl = this.listEl;
    if (!listEl) return;
    listEl.empty();

    if (this.activeTab === "history") {
      this.renderHistory(listEl);
      return;
    }

    const favoritesOnly = this.activeTab === "favorites";
    const snippets = this.plugin.snippetManager.search({
      search: this.searchText,
      favoritesOnly,
      sort: "updated",
    });

    if (snippets.length === 0) {
      const empty = listEl.createDiv({ cls: "canvas-stash-empty" });
      empty.createEl("p", {
        text: favoritesOnly
          ? "No favourite snippets yet."
          : "No snippets match your search.",
      });
      return;
    }

    for (const snippet of snippets) {
      this.renderSnippetRow(listEl, snippet);
    }
  }

  private renderHistory(parent: HTMLElement): void {
    if (!this.plugin.settings.historyEnabled) {
      const empty = parent.createDiv({ cls: "canvas-stash-empty" });
      empty.createEl("p", {
        text: "Clipboard history is disabled in Settings → CanvasStash.",
      });
      return;
    }

    const items = this.plugin.historyManager.search(this.searchText, this.pinnedOnly);
    if (items.length === 0) {
      const empty = parent.createDiv({ cls: "canvas-stash-empty" });
      empty.createEl("p", {
        text:
          this.plugin.historyManager.getAll().length === 0
            ? "No history yet. Items copied via CanvasStash appear here automatically. Your OS clipboard is never monitored."
            : "No history items match your current filter.",
      });
      return;
    }

    for (const item of items) {
      this.renderHistoryCard(parent, item);
    }
  }

  private renderHistoryCard(parent: HTMLElement, item: ClipboardHistoryItem): void {
    const card = parent.createDiv({ cls: "canvas-stash-snippet-card" });
    if (item.pinned) card.addClass("is-pinned");

    const top = card.createDiv({ cls: "canvas-stash-snippet-top" });
    top.createDiv({
      cls: "canvas-stash-snippet-name",
      text: item.label || deriveSnippetName(item.content),
    });

    const badges = top.createDiv({ cls: "canvas-stash-badges" });
    if (item.pinned) {
      badges.createSpan({ cls: "canvas-stash-badge", text: "Pinned" });
    }
    badges.createSpan({ cls: "canvas-stash-badge", text: item.format });

    const preview = item.content.replace(/\r\n/g, "\n").slice(0, 140);
    card.createDiv({
      cls: "canvas-stash-snippet-preview",
      text: item.content.length > 140 ? `${preview}...` : preview,
    });

    const actions = card.createDiv({ cls: "canvas-stash-snippet-actions" });

    const copyBtn = actions.createEl("button", {
      cls: "canvas-stash-action-btn mod-cta",
      text: "Copy",
    });
    copyBtn.addEventListener("click", () => {
      void (async () => {
        const res = await writeTextToClipboard(item.content);
        if (res.ok) {
          await this.plugin.historyManager.record(
            item.content,
            item.format,
            item.source,
            item.label
          );
          new Notice("Copied history item.");
        } else {
          new Notice(`Copy failed: ${res.error ?? "unknown error"}`);
        }
      })();
    });

    this.addIconBtn(actions, "pin", "Toggle pin", item.pinned, async () => {
      await this.plugin.historyManager.togglePin(item.id);
    });

    this.addIconBtn(actions, "bookmark-plus", "Save as snippet", false, () => {
      new SnippetModal(this.app, {
        title: "Save History Item as Snippet",
        initial: {
          name: item.label || deriveSnippetName(item.content),
          content: item.content,
          format: item.format === "url" ? "url" : "markdown",
        },
        categories: this.plugin.snippetManager.getCategories(),
        onSave: async (input) => {
          await this.plugin.snippetManager.create(input);
          new Notice("Saved as snippet.");
        },
      }).open();
    });

    this.addIconBtn(actions, "trash-2", "Delete entry", false, async () => {
      await this.plugin.historyManager.delete(item.id);
    });
  }

  private renderSnippetRow(parent: HTMLElement, snippet: Snippet): void {
    const card = parent.createDiv({ cls: "canvas-stash-snippet-card" });
    if (snippet.pinned) card.addClass("is-pinned");

    const top = card.createDiv({ cls: "canvas-stash-snippet-top" });
    top.createDiv({ cls: "canvas-stash-snippet-name", text: snippet.name });
    top.createSpan({ cls: "canvas-stash-badge", text: snippet.category });

    const preview = snippet.content.replace(/\r\n/g, "\n").slice(0, 120);
    card.createDiv({
      cls: "canvas-stash-snippet-preview",
      text: snippet.content.length > 120 ? `${preview}...` : preview,
    });

    const actions = card.createDiv({ cls: "canvas-stash-snippet-actions" });

    const copyBtn = actions.createEl("button", {
      cls: "canvas-stash-action-btn mod-cta",
      text: "Copy",
    });
    copyBtn.addEventListener("click", () => {
      void (async () => {
        const res = await writeTextToClipboard(snippet.content);
        if (res.ok) {
          await this.plugin.historyManager.record(
            snippet.content,
            "snippet",
            "snippet",
            snippet.name
          );
          new Notice(`Copied snippet "${snippet.name}".`);
        } else {
          new Notice(`Copy failed: ${res.error ?? "unknown error"}`);
        }
      })();
    });

    const insertBtn = actions.createEl("button", {
      cls: "canvas-stash-action-btn",
      text: "Insert",
    });
    insertBtn.addEventListener("click", () => {
      void (async () => {
        await this.plugin.insertSnippetIntoActiveCanvas(snippet);
      })();
    });
  }

  private addIconBtn(
    parent: HTMLElement,
    icon: string,
    label: string,
    active: boolean,
    onClick: () => void | Promise<void>
  ): void {
    const btn = parent.createEl("button", {
      cls: "canvas-stash-icon-btn",
      attr: { "aria-label": label, title: label },
    });
    setIcon(btn, icon);
    if (active) btn.addClass("is-active");
    btn.addEventListener("click", () => {
      void onClick();
    });
  }
}
