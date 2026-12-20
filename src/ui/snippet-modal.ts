import type { App } from "obsidian";
import { Modal, Notice, Setting } from "obsidian";
import { deriveSnippetName, parseTagsInput } from "../snippets/snippet-storage";
import type { Snippet, SnippetFormat, SnippetInput } from "../snippets/snippet-types";

interface SnippetModalOptions {
  title: string;
  initial?: Partial<Snippet>;
  categories?: string[];
  onSave: (input: SnippetInput) => Promise<void>;
}

export class SnippetModal extends Modal {
  private readonly options: SnippetModalOptions;
  private nameValue: string;
  private contentValue: string;
  private formatValue: SnippetFormat;
  private categoryValue: string;
  private tagsValue: string;
  private descriptionValue: string;
  private favoriteValue: boolean;
  private pinnedValue: boolean;

  constructor(app: App, options: SnippetModalOptions) {
    super(app);
    this.options = options;

    const initial = options.initial ?? {};
    this.contentValue = initial.content ?? "";
    this.nameValue = initial.name ?? (this.contentValue ? deriveSnippetName(this.contentValue) : "");
    this.formatValue = initial.format ?? "markdown";
    this.categoryValue = initial.category ?? "General";
    this.tagsValue = Array.isArray(initial.tags) ? initial.tags.join(", ") : "";
    this.descriptionValue = initial.description ?? "";
    this.favoriteValue = initial.favorite ?? false;
    this.pinnedValue = initial.pinned ?? false;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("canvas-stash-modal");

    contentEl.createEl("h2", { text: this.options.title });

    new Setting(contentEl)
      .setName("Name")
      .addText((text) =>
        text
          .setPlaceholder("AI prompt, email intro, command...")
          .setValue(this.nameValue)
          .onChange((value) => {
            this.nameValue = value;
          })
      );

    new Setting(contentEl)
      .setName("Content")
      .setDesc("The text copied when you use this snippet.")
      .addTextArea((area) => {
        area
          .setPlaceholder("Paste or type snippet content...")
          .setValue(this.contentValue)
          .onChange((value) => {
            this.contentValue = value;
          });
        area.inputEl.rows = 7;
        area.inputEl.addClass("canvas-stash-full-width");
      });

    new Setting(contentEl)
      .setName("Format")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("markdown", "Markdown")
          .addOption("plain", "Plain text")
          .addOption("prompt", "AI prompt")
          .addOption("code", "Code")
          .addOption("url", "URL")
          .setValue(this.formatValue)
          .onChange((value) => {
            this.formatValue = value as SnippetFormat;
          })
      );

    new Setting(contentEl)
      .setName("Category")
      .setDesc("Group related snippets together.")
      .addText((text) => {
        text
          .setPlaceholder("General")
          .setValue(this.categoryValue)
          .onChange((value) => {
            this.categoryValue = value;
          });
      });

    new Setting(contentEl)
      .setName("Tags")
      .setDesc("Comma-separated tags (e.g. prompt, email, work).")
      .addText((text) =>
        text
          .setPlaceholder("prompt, work")
          .setValue(this.tagsValue)
          .onChange((value) => {
            this.tagsValue = value;
          })
      );

    new Setting(contentEl)
      .setName("Description")
      .setDesc("Optional short note about when to use this snippet.")
      .addText((text) =>
        text
          .setPlaceholder("Optional description")
          .setValue(this.descriptionValue)
          .onChange((value) => {
            this.descriptionValue = value;
          })
      );

    new Setting(contentEl)
      .setName("Favourite")
      .addToggle((toggle) =>
        toggle.setValue(this.favoriteValue).onChange((value) => {
          this.favoriteValue = value;
        })
      );

    new Setting(contentEl)
      .setName("Pin to top")
      .addToggle((toggle) =>
        toggle.setValue(this.pinnedValue).onChange((value) => {
          this.pinnedValue = value;
        })
      );

    new Setting(contentEl)
      .addButton((button) =>
        button.setButtonText("Cancel").onClick(() => {
          this.close();
        })
      )
      .addButton((button) =>
        button
          .setButtonText("Save snippet")
          .setCta()
          .onClick(async () => {
            if (!this.contentValue.trim()) {
              new Notice("Snippet content cannot be empty.");
              return;
            }
            await this.options.onSave({
              name: this.nameValue,
              content: this.contentValue,
              format: this.formatValue,
              category: this.categoryValue,
              tags: parseTagsInput(this.tagsValue),
              description: this.descriptionValue,
              favorite: this.favoriteValue,
              pinned: this.pinnedValue,
            });
            this.close();
          })
      );
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

export class SnippetImportModal extends Modal {
  private jsonValue = "";
  private readonly onImport: (jsonText: string) => Promise<void>;

  constructor(app: App, onImport: (jsonText: string) => Promise<void>) {
    super(app);
    this.onImport = onImport;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h2", { text: "Import Snippets (JSON)" });
    contentEl.createEl("p", {
      cls: "canvas-stash-settings-note",
      text: "Paste an exported CanvasStash JSON payload. Existing snippets are kept and imported items receive fresh IDs.",
    });

    new Setting(contentEl).addTextArea((area) => {
      area
        .setPlaceholder('{\n  "schemaVersion": 1,\n  "snippets": []\n}')
        .onChange((value) => {
          this.jsonValue = value;
        });
      area.inputEl.rows = 10;
      area.inputEl.addClass("canvas-stash-full-width");
    });

    new Setting(contentEl)
      .addButton((btn) => btn.setButtonText("Cancel").onClick(() => this.close()))
      .addButton((btn) =>
        btn
          .setButtonText("Import")
          .setCta()
          .onClick(async () => {
            if (!this.jsonValue.trim()) {
              new Notice("Paste JSON content to import.");
              return;
            }
            await this.onImport(this.jsonValue);
            this.close();
          })
      );
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
