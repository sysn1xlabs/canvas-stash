import type { App } from "obsidian";
import { Modal, Notice, Setting } from "obsidian";
import { SUPPORTED_TEMPLATE_VARIABLES } from "../templates/template-engine";
import type { TemplateInput, TemplateRecord } from "../templates/template-types";

interface TemplateModalOptions {
  title: string;
  initial?: Partial<TemplateRecord>;
  onSave: (input: TemplateInput) => Promise<void>;
}

export class TemplateModal extends Modal {
  private readonly options: TemplateModalOptions;
  private nameValue: string;
  private categoryValue: string;
  private descriptionValue: string;
  private contentValue: string;

  constructor(app: App, options: TemplateModalOptions) {
    super(app);
    this.options = options;
    const init = options.initial ?? {};
    this.nameValue = init.name ?? "";
    this.categoryValue = init.category ?? "General";
    this.descriptionValue = init.description ?? "";
    this.contentValue = init.content ?? "";
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h2", { text: this.options.title });

    new Setting(contentEl).setName("Name").addText((text) =>
      text
        .setPlaceholder("Template name...")
        .setValue(this.nameValue)
        .onChange((v) => (this.nameValue = v))
    );

    new Setting(contentEl).setName("Category").addText((text) =>
      text
        .setPlaceholder("Prompts, Email, Research...")
        .setValue(this.categoryValue)
        .onChange((v) => (this.categoryValue = v))
    );

    new Setting(contentEl).setName("Description").addText((text) =>
      text
        .setPlaceholder("Optional short description")
        .setValue(this.descriptionValue)
        .onChange((v) => (this.descriptionValue = v))
    );

    new Setting(contentEl)
      .setName("Template content")
      .setDesc("Supports safe variables: {{date}}, {{time}}, {{title}}, {{clipboard}}, {{selection}}.")
      .addTextArea((area) => {
        area
          .setPlaceholder("## {{title}}\nCreated on {{date}} at {{time}}\n\n{{selection}}")
          .setValue(this.contentValue)
          .onChange((v) => (this.contentValue = v));
        area.inputEl.rows = 8;
        area.inputEl.addClass("canvas-stash-full-width");
      });

    const hints = contentEl.createDiv({ cls: "canvas-stash-settings-note" });
    hints.setText(
      `Variables: ${SUPPORTED_TEMPLATE_VARIABLES.map((v) => v.token).join("  ")}`
    );

    new Setting(contentEl)
      .addButton((btn) => btn.setButtonText("Cancel").onClick(() => this.close()))
      .addButton((btn) =>
        btn
          .setButtonText("Save template")
          .setCta()
          .onClick(async () => {
            if (!this.contentValue.trim()) {
              new Notice("Template content cannot be empty.");
              return;
            }
            await this.options.onSave({
              name: this.nameValue,
              category: this.categoryValue,
              description: this.descriptionValue,
              content: this.contentValue,
            });
            this.close();
          })
      );
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
