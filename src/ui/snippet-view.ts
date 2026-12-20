import { ItemView, Notice, WorkspaceLeaf, setIcon } from "obsidian";
import { writeTextToClipboard } from "../clipboard/clipboard-service";
import type CanvasStashPlugin from "../main";
import type { Snippet, SnippetSortOrder } from "../snippets/snippet-types";
import { SnippetImportModal, SnippetModal } from "./snippet-modal";

export const VIEW_TYPE_SNIPPETS = "canvas-stash-snippets";

export class SnippetSidebarView extends ItemView {
  private readonly plugin: CanvasStashPlugin;
  private searchText = "";
  private selectedCategory = "all";
  private favoritesOnly = false;
  private sortOrder: SnippetSortOrder = "updated";
  private unsubscribe?: () => void;
  private listEl?: HTMLElement;
  private categorySelectEl?: HTMLSelectElement;

  constructor(leaf: WorkspaceLeaf, plugin: CanvasStashPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return VIEW_TYPE_SNIPPETS;
  }

  getDisplayText(): string {
    return "Smart Snippets";
  }

  getIcon(): string {
    return "bookmark";
  }

  async onOpen(): Promise<void> {
    this.unsubscribe = this.plugin.snippetManager.onChange(() => {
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
    header.createEl("h4", { text: "Smart Snippets" });

    const headerActions = header.createDiv({ cls: "canvas-stash-header-actions" });

    const newBtn = headerActions.createEl("button", {
      cls: "canvas-stash-icon-btn mod-cta",
      attr: { "aria-label": "New snippet", title: "New snippet" },
    });
    setIcon(newBtn, "plus");
    newBtn.addEventListener("click", () => {
      new SnippetModal(this.app, {
        title: "New Snippet",
        categories: this.plugin.snippetManager.getCategories(),
        onSave: async (input) => {
          await this.plugin.snippetManager.create(input);
          new Notice("Snippet saved.");
        },
      }).open();
    });

    const importBtn = headerActions.createEl("button", {
      cls: "canvas-stash-icon-btn",
      attr: { "aria-label": "Import snippets JSON", title: "Import JSON" },
    });
    setIcon(importBtn, "upload");
    importBtn.addEventListener("click", () => {
      new SnippetImportModal(this.app, async (jsonText) => {
        const result = await this.plugin.snippetManager.importFromJson(jsonText);
        if (result.errors.length > 0) {
          new Notice(`Import failed: ${result.errors[0]}`);
          return;
        }
        const skippedMsg = result.skipped > 0 ? ` (${result.skipped} skipped)` : "";
        new Notice(`Imported ${result.added} snippet(s)${skippedMsg}.`);
      }).open();
    });

    const exportBtn = headerActions.createEl("button", {
      cls: "canvas-stash-icon-btn",
      attr: { "aria-label": "Copy exported snippets JSON", title: "Export JSON to clipboard" },
    });
    setIcon(exportBtn, "download");
    exportBtn.addEventListener("click", () => {
      void (async () => {
        const json = this.plugin.snippetManager.exportToJson();
        const res = await writeTextToClipboard(json);
        if (res.ok) {
          new Notice("Exported snippets JSON copied to clipboard.");
        } else {
          new Notice(`Export failed: ${res.error ?? "unknown error"}`);
        }
      })();
    });

    const controls = container.createDiv({ cls: "canvas-stash-controls" });
    const searchInput = controls.createEl("input", {
      type: "search",
      cls: "canvas-stash-search",
      attr: { placeholder: "Search snippets, tags, content..." },
    });
    searchInput.value = this.searchText;
    searchInput.addEventListener("input", () => {
      this.searchText = searchInput.value;
      this.renderList();
    });

    const filterRow = controls.createDiv({ cls: "canvas-stash-filter-row" });

    this.categorySelectEl = filterRow.createEl("select", { cls: "dropdown" });
    this.refreshCategories();
    this.categorySelectEl.addEventListener("change", () => {
      this.selectedCategory = this.categorySelectEl?.value ?? "all";
      this.renderList();
    });

    const sortSelect = filterRow.createEl("select", { cls: "dropdown" });
    sortSelect.createEl("option", { value: "updated", text: "Recently edited" });
    sortSelect.createEl("option", { value: "created", text: "Newest" });
    sortSelect.createEl("option", { value: "name", text: "Name (A–Z)" });
    sortSelect.value = this.sortOrder;
    sortSelect.addEventListener("change", () => {
      this.sortOrder = sortSelect.value as SnippetSortOrder;
      this.renderList();
    });

    const favToggle = filterRow.createEl("button", {
      cls: "canvas-stash-icon-btn",
      attr: { "aria-label": "Favourites only", title: "Toggle favourites only" },
    });
    setIcon(favToggle, "star");
    if (this.favoritesOnly) favToggle.addClass("is-active");
    favToggle.addEventListener("click", () => {
      this.favoritesOnly = !this.favoritesOnly;
      favToggle.toggleClass("is-active", this.favoritesOnly);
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
    for (const category of this.plugin.snippetManager.getCategories()) {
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

    const snippets = this.plugin.snippetManager.search({
      search: this.searchText,
      category: this.selectedCategory,
      favoritesOnly: this.favoritesOnly,
      sort: this.sortOrder,
    });

    if (snippets.length === 0) {
      const empty = listEl.createDiv({ cls: "canvas-stash-empty" });
      empty.createEl("p", {
        text:
          this.plugin.snippetManager.getAll().length === 0
            ? "No snippets saved yet. Right-click a Canvas card and choose 'Save as snippet', or click + above."
            : "No snippets match your current filter.",
      });
      return;
    }

    for (const snippet of snippets) {
      this.renderSnippetCard(listEl, snippet);
    }
  }

  private renderSnippetCard(parent: HTMLElement, snippet: Snippet): void {
    const card = parent.createDiv({ cls: "canvas-stash-snippet-card" });
    if (snippet.pinned) card.addClass("is-pinned");

    const top = card.createDiv({ cls: "canvas-stash-snippet-top" });
    top.createDiv({ cls: "canvas-stash-snippet-name", text: snippet.name });

    const badges = top.createDiv({ cls: "canvas-stash-badges" });
    if (snippet.pinned) {
      const pinBadge = badges.createSpan({ cls: "canvas-stash-badge", text: "Pinned" });
      void pinBadge;
    }
    badges.createSpan({ cls: "canvas-stash-badge", text: snippet.category });

    const preview = snippet.content.replace(/\r\n/g, "\n").slice(0, 140);
    card.createDiv({
      cls: "canvas-stash-snippet-preview",
      text: snippet.content.length > 140 ? `${preview}...` : preview,
    });

    if (snippet.tags.length > 0) {
      const tagRow = card.createDiv({ cls: "canvas-stash-tags" });
      for (const tag of snippet.tags) {
        tagRow.createSpan({ cls: "canvas-stash-tag", text: `#${tag}` });
      }
    }

    const actions = card.createDiv({ cls: "canvas-stash-snippet-actions" });

    const copyBtn = actions.createEl("button", {
      cls: "canvas-stash-action-btn mod-cta",
      text: "Copy",
    });
    copyBtn.addEventListener("click", () => {
      void (async () => {
        const res = await writeTextToClipboard(snippet.content);
        if (res.ok) {
          new Notice(`Copied snippet "${snippet.name}".`);
        } else {
          new Notice(`Copy failed: ${res.error ?? "unknown error"}`);
        }
      })();
    });

    const insertBtn = actions.createEl("button", {
      cls: "canvas-stash-action-btn",
      attr: { "aria-label": "Insert into Canvas", title: "Insert into active Canvas" },
      text: "Insert",
    });
    insertBtn.addEventListener("click", () => {
      void (async () => {
        await this.plugin.insertSnippetIntoActiveCanvas(snippet);
      })();
    });

    this.addIconAction(actions, snippet.favorite ? "star" : "star", "Toggle favourite", snippet.favorite, async () => {
      await this.plugin.snippetManager.toggleFavorite(snippet.id);
    });

    this.addIconAction(actions, "pin", "Toggle pin", snippet.pinned, async () => {
      await this.plugin.snippetManager.togglePin(snippet.id);
    });

    this.addIconAction(actions, "edit", "Edit snippet", false, () => {
      new SnippetModal(this.app, {
        title: "Edit Snippet",
        initial: snippet,
        categories: this.plugin.snippetManager.getCategories(),
        onSave: async (input) => {
          await this.plugin.snippetManager.update(snippet.id, input);
          new Notice("Snippet updated.");
        },
      }).open();
    });

    this.addIconAction(actions, "copy-plus", "Duplicate snippet", false, async () => {
      await this.plugin.snippetManager.duplicate(snippet.id);
      new Notice("Snippet duplicated.");
    });

    this.addIconAction(actions, "trash-2", "Delete snippet", false, async () => {
      await this.plugin.snippetManager.delete(snippet.id);
      new Notice(`Deleted snippet "${snippet.name}".`);
    });
  }

  private addIconAction(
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
