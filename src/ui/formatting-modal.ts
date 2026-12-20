import type { App } from "obsidian";
import { Modal, Notice, Setting } from "obsidian";
import { writeTextToClipboard } from "../clipboard/clipboard-service";
import {
  applyPreset,
  getAllPresets,
  type CustomPresetRecord,
} from "../formatting/format-presets";
import { formatJson, minifyJson, validateJson } from "../formatting/json-tools";
import {
  appendDivider,
  cleanupMarkdown,
  csvToList,
  formatAsHeading,
  formatAsLink,
  listToCsv,
  normalizeIndentation,
  removeDuplicateBlankLines,
  removeExcessWhitespace,
  stripFormatting,
  toBlockquote,
  toChecklist,
  toLowerCase,
  toOrderedList,
  toTitleCase,
  toUnorderedList,
  toUpperCase,
  wrapBold,
  wrapCodeBlock,
  wrapInlineCode,
  wrapItalic,
  wrapStrikethrough,
} from "../formatting/text-tools";
import type CanvasStashPlugin from "../main";
import { deriveSnippetName } from "../snippets/snippet-storage";
import { SnippetModal } from "./snippet-modal";

interface FormattingModalOptions {
  initialText?: string;
  onApplyToEditor?: (text: string) => void;
}

export class FormattingModal extends Modal {
  private readonly plugin: CanvasStashPlugin;
  private readonly options: FormattingModalOptions;
  private readonly originalText: string;
  private currentText: string;
  private inputEl?: HTMLTextAreaElement;
  private previewEl?: HTMLPreElement;
  private statusEl?: HTMLDivElement;

  constructor(
    app: App,
    plugin: CanvasStashPlugin,
    options: FormattingModalOptions = {}
  ) {
    super(app);
    this.plugin = plugin;
    this.options = options;
    this.originalText = options.initialText ?? "";
    this.currentText = this.originalText;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("canvas-stash-format-modal");

    contentEl.createEl("h2", { text: "Formatting Toolkit" });
    contentEl.createEl("p", {
      cls: "canvas-stash-settings-note",
      text: "Preview changes before copying. Original Canvas cards are never modified.",
    });

    this.inputEl = contentEl.createEl("textarea", {
      cls: "canvas-stash-format-textarea",
      attr: { placeholder: "Paste or type text to format...", rows: "6" },
    });
    this.inputEl.value = this.currentText;
    this.inputEl.addEventListener("input", () => {
      this.currentText = this.inputEl?.value ?? "";
      this.updatePreview();
    });

    this.renderPresetBar(contentEl);
    this.renderTransformButtons(contentEl);

    contentEl.createDiv({
      cls: "canvas-stash-section-label",
      text: "Preview",
    });
    this.previewEl = contentEl.createEl("pre", {
      cls: "canvas-stash-preview",
    });
    this.statusEl = contentEl.createDiv({ cls: "canvas-stash-settings-note" });
    this.updatePreview();

    const actions = contentEl.createDiv({ cls: "canvas-stash-modal-actions" });

    const resetBtn = actions.createEl("button", { text: "Reset" });
    resetBtn.addEventListener("click", () => {
      this.setText(this.originalText, "Reset to original text.");
    });

    const saveSnippetBtn = actions.createEl("button", { text: "Save as snippet" });
    saveSnippetBtn.addEventListener("click", () => {
      if (!this.currentText.trim()) {
        new Notice("Nothing to save as a snippet.");
        return;
      }
      new SnippetModal(this.app, {
        title: "Save Formatted Text as Snippet",
        initial: {
          name: deriveSnippetName(this.currentText),
          content: this.currentText,
          format: "markdown",
        },
        categories: this.plugin.snippetManager.getCategories(),
        onSave: async (input) => {
          await this.plugin.snippetManager.create(input);
          new Notice("Saved formatted snippet.");
        },
      }).open();
    });

    if (this.options.onApplyToEditor) {
      const applyBtn = actions.createEl("button", { text: "Replace selection" });
      applyBtn.addEventListener("click", () => {
        this.options.onApplyToEditor?.(this.currentText);
        new Notice("Applied formatted text.");
        this.close();
      });
    }

    const copyBtn = actions.createEl("button", {
      cls: "mod-cta",
      text: "Copy result",
    });
    copyBtn.addEventListener("click", () => {
      void (async () => {
        if (!this.currentText) {
          new Notice("Nothing to copy.");
          return;
        }
        const res = await writeTextToClipboard(this.currentText);
        if (res.ok) {
          await this.plugin.historyManager.record(
            this.currentText,
            "text",
            "manual",
            deriveSnippetName(this.currentText)
          );
          new Notice("Copied formatted text.");
        } else {
          new Notice(`Copy failed: ${res.error ?? "unknown error"}`);
        }
      })();
    });
  }

  private renderPresetBar(parent: HTMLElement): void {
    const presets = getAllPresets(this.plugin.customPresets);
    const row = new Setting(parent)
      .setName("Preset")
      .setDesc("Apply a built-in or custom format preset.");

    let selectedId = presets[0]?.id ?? "";
    row.addDropdown((dropdown) => {
      for (const preset of presets) {
        dropdown.addOption(preset.id, preset.name);
      }
      dropdown.setValue(selectedId);
      dropdown.onChange((val) => {
        selectedId = val;
      });
    });

    row.addButton((btn) =>
      btn.setButtonText("Apply preset").onClick(() => {
        const preset = presets.find((p) => p.id === selectedId);
        if (!preset) return;
        const result = applyPreset(preset, this.currentText);
        this.setText(result, `Applied preset: ${preset.name}`);
      })
    );

    row.addButton((btn) =>
      btn.setButtonText("+ Custom").onClick(() => {
        new CustomPresetModal(this.app, async (preset) => {
          await this.plugin.addCustomPreset(preset);
          new Notice(`Saved custom preset "${preset.name}".`);
          this.onOpen();
        }).open();
      })
    );
  }

  private renderTransformButtons(parent: HTMLElement): void {
    const grid = parent.createDiv({ cls: "canvas-stash-transform-grid" });

    const ops: Array<{ label: string; fn: (t: string) => string }> = [
      { label: "Cleanup MD", fn: cleanupMarkdown },
      { label: "Plain text", fn: stripFormatting },
      { label: "Trim spaces", fn: removeExcessWhitespace },
      { label: "Dedupe blanks", fn: removeDuplicateBlankLines },
      { label: "UPPER", fn: toUpperCase },
      { label: "lower", fn: toLowerCase },
      { label: "Title Case", fn: toTitleCase },
      { label: "List -> CSV", fn: listToCsv },
      { label: "CSV -> List", fn: (t) => csvToList(t) },
      { label: "Bullets", fn: toUnorderedList },
      { label: "Numbered", fn: toOrderedList },
      { label: "Checklist", fn: toChecklist },
      { label: "Quote", fn: toBlockquote },
      { label: "Heading", fn: (t) => formatAsHeading(t, 2) },
      { label: "Bold", fn: wrapBold },
      { label: "Italic", fn: wrapItalic },
      { label: "Strike", fn: wrapStrikethrough },
      { label: "`Code`", fn: wrapInlineCode },
      { label: "Code block", fn: (t) => wrapCodeBlock(t) },
      { label: "Link", fn: formatAsLink },
      { label: "Divider", fn: appendDivider },
      { label: "Indent 2sp", fn: (t) => normalizeIndentation(t, 2) },
    ];

    for (const op of ops) {
      const btn = grid.createEl("button", {
        cls: "canvas-stash-action-btn",
        text: op.label,
      });
      btn.addEventListener("click", () => {
        this.setText(op.fn(this.currentText), `Applied: ${op.label}`);
      });
    }

    const formatJsonBtn = grid.createEl("button", {
      cls: "canvas-stash-action-btn",
      text: "Format JSON",
    });
    formatJsonBtn.addEventListener("click", () => {
      const res = formatJson(this.currentText, 2);
      if (res.valid && res.formatted) {
        this.setText(res.formatted, "Valid JSON formatted.");
      } else {
        this.setStatus(`JSON error: ${res.error ?? "Invalid JSON"}`);
      }
    });

    const minifyJsonBtn = grid.createEl("button", {
      cls: "canvas-stash-action-btn",
      text: "Minify JSON",
    });
    minifyJsonBtn.addEventListener("click", () => {
      const res = minifyJson(this.currentText);
      if (res.valid && res.minified) {
        this.setText(res.minified, "Valid JSON minified.");
      } else {
        this.setStatus(`JSON error: ${res.error ?? "Invalid JSON"}`);
      }
    });

    const validateJsonBtn = grid.createEl("button", {
      cls: "canvas-stash-action-btn",
      text: "Validate JSON",
    });
    validateJsonBtn.addEventListener("click", () => {
      const res = validateJson(this.currentText);
      this.setStatus(
        res.valid ? "JSON is valid." : `Invalid JSON: ${res.error ?? "parse error"}`
      );
    });
  }

  private setText(value: string, status?: string): void {
    this.currentText = value;
    if (this.inputEl) {
      this.inputEl.value = value;
    }
    this.updatePreview();
    if (status) this.setStatus(status);
  }

  private updatePreview(): void {
    if (this.previewEl) {
      this.previewEl.setText(this.currentText || "(empty)");
    }
  }

  private setStatus(message: string): void {
    if (this.statusEl) {
      this.statusEl.setText(message);
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

class CustomPresetModal extends Modal {
  private name = "";
  private description = "";
  private prefix = "";
  private suffix = "";
  private stripMarkdown = false;
  private readonly onSave: (preset: CustomPresetRecord) => Promise<void>;

  constructor(app: App, onSave: (preset: CustomPresetRecord) => Promise<void>) {
    super(app);
    this.onSave = onSave;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: "New Custom Formatting Preset" });

    new Setting(contentEl).setName("Name").addText((t) =>
      t.setPlaceholder("Support reply").onChange((v) => (this.name = v))
    );
    new Setting(contentEl).setName("Description").addText((t) =>
      t.setPlaceholder("Wraps text as a support reply").onChange((v) => (this.description = v))
    );
    new Setting(contentEl).setName("Prefix").addTextArea((t) => {
      t.setPlaceholder("Optional text added before...").onChange((v) => (this.prefix = v));
      t.inputEl.rows = 3;
    });
    new Setting(contentEl).setName("Suffix").addTextArea((t) => {
      t.setPlaceholder("Optional text added after...").onChange((v) => (this.suffix = v));
      t.inputEl.rows = 3;
    });
    new Setting(contentEl).setName("Strip Markdown first").addToggle((t) =>
      t.setValue(false).onChange((v) => (this.stripMarkdown = v))
    );

    new Setting(contentEl)
      .addButton((b) => b.setButtonText("Cancel").onClick(() => this.close()))
      .addButton((b) =>
        b
          .setButtonText("Save preset")
          .setCta()
          .onClick(async () => {
            if (!this.name.trim()) {
              new Notice("Preset name is required.");
              return;
            }
            await this.onSave({
              id: `preset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
              name: this.name.trim(),
              description: this.description.trim() || "Custom preset",
              prefix: this.prefix,
              suffix: this.suffix,
              stripMarkdown: this.stripMarkdown,
            });
            this.close();
          })
      );
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
