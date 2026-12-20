import type { App } from "obsidian";
import { Notice, PluginSettingTab, Setting } from "obsidian";
import type { CopyFormat } from "../clipboard/clipboard-types";
import type { AnchorVisibility, RoutingStyle } from "../connectors/connector-types";
import { detectAdvancedCanvas } from "../integrations/advanced-canvas";
import type CanvasStashPlugin from "../main";

export class CanvasStashSettingTab extends PluginSettingTab {
  private readonly plugin: CanvasStashPlugin;

  constructor(app: App, plugin: CanvasStashPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl).setName("Quick Copy").setHeading();

    new Setting(containerEl)
      .setName("Default copy format")
      .setDesc("Format used by the 'Copy card (default format)' command.")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("markdown", "Markdown")
          .addOption("plain", "Plain text")
          .addOption("title", "Title only")
          .addOption("body", "Body only")
          .addOption("url", "URL")
          .addOption("wikilink", "Wikilink")
          .setValue(this.plugin.settings.defaultCopyFormat)
          .onChange(async (value) => {
            this.plugin.settings.defaultCopyFormat = value as CopyFormat;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Show context menu actions")
      .setDesc("Add CanvasStash copy items when right-clicking Canvas cards or selections.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.showContextMenu)
          .onChange(async (value) => {
            this.plugin.settings.showContextMenu = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Show copy notifications")
      .setDesc("Display a brief Obsidian notice after copying content.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.showNotices)
          .onChange(async (value) => {
            this.plugin.settings.showNotices = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Multi-card separator")
      .setDesc("Text inserted between cards when copying multiple selected cards. Use \\n for new lines.")
      .addText((text) =>
        text
          .setPlaceholder("\\n\\n---\\n\\n")
          .setValue(encodeEscapes(this.plugin.settings.multiCardSeparator))
          .onChange(async (value) => {
            this.plugin.settings.multiCardSeparator = decodeEscapes(value);
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl).setName("Clipboard History & Privacy").setHeading();

    new Setting(containerEl)
      .setName("Enable clipboard history")
      .setDesc("Records only content copied through CanvasStash. Never monitors your OS clipboard.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.historyEnabled)
          .onChange(async (value) => {
            this.plugin.settings.historyEnabled = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Maximum history entries")
      .setDesc("Between 10 and 500 entries. Pinned entries are preserved when trimming.")
      .addText((text) =>
        text
          .setPlaceholder("50")
          .setValue(String(this.plugin.settings.maxHistoryEntries))
          .onChange(async (value) => {
            const parsed = Number.parseInt(value, 10);
            if (!Number.isNaN(parsed)) {
              this.plugin.settings.maxHistoryEntries = Math.max(10, Math.min(500, parsed));
              await this.plugin.saveSettings();
            }
          })
      );

    new Setting(containerEl)
      .setName("Ignore duplicate entries")
      .setDesc("Moves an existing matching item to the top instead of creating a duplicate.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.ignoreDuplicateHistory)
          .onChange(async (value) => {
            this.plugin.settings.ignoreDuplicateHistory = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Exclude likely sensitive content")
      .setDesc("Skips saving text matching common API key, private key, or password patterns.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.excludeSensitiveContent)
          .onChange(async (value) => {
            this.plugin.settings.excludeSensitiveContent = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Clear clipboard history")
      .setDesc("Remove unpinned entries or clear all recorded history.")
      .addButton((btn) =>
        btn.setButtonText("Clear unpinned").onClick(async () => {
          await this.plugin.historyManager.clear(true);
          new Notice("Cleared unpinned clipboard history.");
        })
      )
      .addButton((btn) =>
        btn
          .setButtonText("Clear all")
          .setWarning()
          .onClick(async () => {
            await this.plugin.historyManager.clear(false);
            new Notice("Cleared all clipboard history.");
          })
      );

    new Setting(containerEl).setName("Canvas Connector+").setHeading();

    new Setting(containerEl)
      .setName("Default routing style")
      .setDesc("Default style when opening a connector in Canvas Connector+.")
      .addDropdown((d) =>
        d
          .addOption("straight", "Straight")
          .addOption("curved", "Curved")
          .addOption("orthogonal", "Orthogonal (90°)")
          .addOption("rounded-orthogonal", "Rounded orthogonal")
          .addOption("custom", "Custom waypoints")
          .setValue(this.plugin.settings.defaultRoutingStyle)
          .onChange(async (value) => {
            this.plugin.settings.defaultRoutingStyle = value as RoutingStyle;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Default anchor visibility")
      .setDesc("Show draggable waypoint handles by default or keep them hidden.")
      .addDropdown((d) =>
        d
          .addOption("visible", "Visible")
          .addOption("hidden", "Hidden")
          .setValue(this.plugin.settings.defaultAnchorVisibility)
          .onChange(async (value) => {
            this.plugin.settings.defaultAnchorVisibility = value as AnchorVisibility;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Snap waypoints to grid")
      .setDesc("Snap dragged waypoints to a 10px grid in Canvas Connector+.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.connectorSnapToGrid).onChange(async (value) => {
          this.plugin.settings.connectorSnapToGrid = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Clear saved connector routes")
      .setDesc(`Stored locally in plugin data (${this.plugin.routeManager.getAll().length} saved route(s)).`)
      .addButton((btn) =>
        btn
          .setButtonText("Clear routes")
          .setWarning()
          .onClick(async () => {
            await this.plugin.routeManager.clearAll();
            new Notice("Cleared all saved connector routes.");
            this.display();
          })
      );

    new Setting(containerEl).setName("Optional Integrations").setHeading();

    const acStatus = detectAdvancedCanvas(this.app);
    const statusText = acStatus.enabled
      ? `Detected & enabled${acStatus.version ? ` (v${acStatus.version})` : ""}.`
      : acStatus.installed
        ? `Installed but disabled${acStatus.version ? ` (v${acStatus.version})` : ""}.`
        : "Not installed. CanvasStash works fully without it.";

    new Setting(containerEl)
      .setName("Advanced Canvas integration (optional)")
      .setDesc(`Enables extra actions such as Copy node embed wikilink (![[canvas#node-id]]). Status: ${statusText}`)
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableAdvancedCanvasIntegration)
          .onChange(async (value) => {
            this.plugin.settings.enableAdvancedCanvasIntegration = value;
            await this.plugin.saveSettings();
          })
      );

    containerEl.createEl("p", {
      cls: "canvas-stash-settings-note",
      text: "CanvasStash runs locally, never modifies your .canvas files when copying or saving routes, and collects no telemetry.",
    });
  }
}

function encodeEscapes(value: string): string {
  return value.replace(/\n/g, "\\n").replace(/\t/g, "\\t");
}

function decodeEscapes(value: string): string {
  return value.replace(/\\n/g, "\n").replace(/\\t/g, "\t");
}
