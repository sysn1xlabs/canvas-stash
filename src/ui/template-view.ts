import { ItemView, Notice, WorkspaceLeaf, setIcon } from "obsidian";
import { writeTextToClipboard } from "../clipboard/clipboard-service";
import type CanvasStashPlugin from "../main";
import type { TemplateRecord } from "../templates/template-types";
import { TemplateModal } from "./template-modal";

export const VIEW_TYPE_TEMPLATES = "canvas-stash-templates";

export class TemplateSidebarView extends ItemView {
  private readonly plugin: CanvasStashPlugin;
  private searchText = "";
  private selectedCategory = "all";
  private unsubscribe?: () => void;
  private listEl?: HTMLElement;
  private categorySelectEl?: HTMLSelectElement;

  constructor(leaf: WorkspaceLeaf, plugin: CanvasStashPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return VIEW_TYPE_TEMPLATES;
  }

  getDisplayText(): string {
    return "Templates";
  }

  getIcon(): string {
    return "layout-template";
  }

  async onOpen(): Promise<void> {
    this.unsubscribe = this.plugin.templateManager.onChange(() => {
      this.refreshCategories();
      this.renderList();
    });
    this.renderShell();
    this.renderList();
  }

  async onClose(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private renderShell(): void {
    const container = this.containerEl.children[1] as HTMLElement;
    container.empty();
    container.addClass("canvas-stash-sidebar");

    const header = container.createDiv({ cls: "canvas-stash-header" });
    header.createEl("h4", { text: "Templates" });

    const newBtn = header.createEl("button", {
      cls: "canvas-stash-icon-btn mod-cta",
      attr: { "aria-label": "New template", title: "New template" },
    });
    setIcon(newBtn, "plus");
    newBtn.addEventListener("click", () => {
      new TemplateModal(this.app, {
        title: "New Template",
        onSave: async (input) => {
          await this.plugin.templateManager.create(input);
          new Notice("Template saved.");
        },
      }).open();
    });

    const controls = container.createDiv({ cls: "canvas-stash-controls" });
    const searchInput = controls.createEl("input", {
      type: "search",
      cls: "canvas-stash-search",
      attr: { placeholder: "Search templates..." },
    });
    searchInput.value = this.searchText;
    searchInput.addEventListener("input", () => {
      this.searchText = searchInput.value;
      this.renderList();
    });

    this.categorySelectEl = controls.createEl("select", { cls: "dropdown" });
    this.refreshCategories();
    this.categorySelectEl.addEventListener("change", () => {
      this.selectedCategory = this.categorySelectEl?.value ?? "all";
      this.renderList();
    });

    this.listEl = container.createDiv({ cls: "canvas-stash-snippet-list" });
  }

  private refreshCategories(): void {
    const select = this.categorySelectEl;
    if (!select) return;
    const current = this.selectedCategory;
    select.empty();
    select.createEl("option", { value: "all", text: "All categories" });
    for (const category of this.plugin.templateManager.getCategories()) {
      select.createEl("option", { value: category, text: category });
    }
    select.value = current;
    if (!select.value) {
      select.value = "all";
      this.selectedCategory = "all";
    }
  }

  private renderList(): void {
    const listEl = this.listEl;
    if (!listEl) return;
    listEl.empty();

    const templates = this.plugin.templateManager.search(
      this.searchText,
      this.selectedCategory
    );

    if (templates.length === 0) {
      const empty = listEl.createDiv({ cls: "canvas-stash-empty" });
      empty.createEl("p", { text: "No templates match your current filter." });
      return;
    }

    for (const tpl of templates) {
      this.renderCard(listEl, tpl);
    }
  }

  private renderCard(parent: HTMLElement, tpl: TemplateRecord): void {
    const card = parent.createDiv({ cls: "canvas-stash-snippet-card" });

    const top = card.createDiv({ cls: "canvas-stash-snippet-top" });
    top.createDiv({ cls: "canvas-stash-snippet-name", text: tpl.name });

    const badges = top.createDiv({ cls: "canvas-stash-badges" });
    if (tpl.builtIn) {
      badges.createSpan({ cls: "canvas-stash-badge", text: "Built-in" });
    }
    badges.createSpan({ cls: "canvas-stash-badge", text: tpl.category });

    const preview = tpl.content.replace(/\r\n/g, "\n").slice(0, 140);
    card.createDiv({
      cls: "canvas-stash-snippet-preview",
      text: tpl.content.length > 140 ? `${preview}...` : preview,
    });

    const actions = card.createDiv({ cls: "canvas-stash-snippet-actions" });

    const copyBtn = actions.createEl("button", {
      cls: "canvas-stash-action-btn mod-cta",
      text: "Copy",
    });
    copyBtn.addEventListener("click", () => {
      void (async () => {
        const expanded = await this.plugin.expandTemplateNow(tpl);
        const res = await writeTextToClipboard(expanded);
        if (res.ok) {
          await this.plugin.historyManager.record(expanded, "text", "manual", tpl.name);
          new Notice(`Copied expanded template "${tpl.name}".`);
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
        await this.plugin.insertTemplateIntoActiveCanvas(tpl);
      })();
    });

    this.addIconBtn(actions, "copy-plus", "Duplicate template", async () => {
      await this.plugin.templateManager.duplicate(tpl.id);
      new Notice("Template duplicated.");
    });

    if (!tpl.builtIn) {
      this.addIconBtn(actions, "edit", "Edit template", () => {
        new TemplateModal(this.app, {
          title: "Edit Template",
          initial: tpl,
          onSave: async (input) => {
            await this.plugin.templateManager.update(tpl.id, input);
            new Notice("Template updated.");
          },
        }).open();
      });

      this.addIconBtn(actions, "trash-2", "Delete template", async () => {
        await this.plugin.templateManager.delete(tpl.id);
        new Notice(`Deleted template "${tpl.name}".`);
      });
    }
  }

  private addIconBtn(
    parent: HTMLElement,
    icon: string,
    label: string,
    onClick: () => void | Promise<void>
  ): void {
    const btn = parent.createEl("button", {
      cls: "canvas-stash-icon-btn",
      attr: { "aria-label": label, title: label },
    });
    setIcon(btn, icon);
    btn.addEventListener("click", () => {
      void onClick();
    });
  }
}
