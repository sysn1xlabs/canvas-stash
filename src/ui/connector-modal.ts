import type { App } from "obsidian";
import { Modal, Notice, Setting } from "obsidian";
import { writeTextToClipboard } from "../clipboard/clipboard-service";
import type {
  AnchorVisibility,
  EdgeRouteConfig,
  RoutingStyle,
  Waypoint,
} from "../connectors/connector-types";
import {
  buildConnectorPath,
  snapPointToGrid,
} from "../connectors/routing-engine";
import type CanvasStashPlugin from "../main";

const SVG_NS = "http://www.w3.org/2000/svg";
const START_PT: Waypoint = { x: 70, y: 120 };
const END_PT: Waypoint = { x: 470, y: 120 };

interface ConnectorModalOptions {
  canvasPath: string;
  edgeId: string;
}

export class ConnectorPlusModal extends Modal {
  private readonly plugin: CanvasStashPlugin;
  private config: EdgeRouteConfig;
  private svgEl?: SVGSVGElement;
  private draggingIndex: number | null = null;

  constructor(
    app: App,
    plugin: CanvasStashPlugin,
    options: ConnectorModalOptions
  ) {
    super(app);
    this.plugin = plugin;

    const existing = plugin.routeManager.getRoute(options.canvasPath, options.edgeId);
    this.config = existing
      ? {
          ...existing,
          waypoints: existing.waypoints.map((wp) => ({ ...wp })),
        }
      : {
          canvasPath: options.canvasPath,
          edgeId: options.edgeId,
          style: plugin.settings.defaultRoutingStyle,
          waypoints: [{ x: 270, y: 60 }],
          cornerRadius: 12,
          lineWidth: 2,
          color: "#7c7cff",
          anchorVisibility: plugin.settings.defaultAnchorVisibility,
          snapToGrid: plugin.settings.connectorSnapToGrid,
          updatedAt: new Date().toISOString(),
        };
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("canvas-stash-format-modal");

    contentEl.createEl("h2", { text: "Canvas Connector+" });
    contentEl.createEl("p", {
      cls: "canvas-stash-settings-note",
      text: "Routes are stored locally in plugin data so your .canvas files stay 100% JSON Canvas v1.0 compliant. Click the preview canvas to add a waypoint, drag handles to reposition, or double-click a handle to remove it.",
    });

    new Setting(contentEl)
      .setName("Routing style")
      .addDropdown((d) =>
        d
          .addOption("straight", "Straight")
          .addOption("curved", "Curved")
          .addOption("orthogonal", "Orthogonal (90°)")
          .addOption("rounded-orthogonal", "Rounded orthogonal")
          .addOption("custom", "Custom waypoints")
          .setValue(this.config.style)
          .onChange((val) => {
            this.config.style = val as RoutingStyle;
            this.renderSvg();
          })
      );

    new Setting(contentEl)
      .setName("Anchor visibility")
      .addDropdown((d) =>
        d
          .addOption("visible", "Visible handles")
          .addOption("hidden", "Hidden (clean line)")
          .setValue(this.config.anchorVisibility)
          .onChange((val) => {
            this.config.anchorVisibility = val as AnchorVisibility;
            this.renderSvg();
          })
      );

    new Setting(contentEl)
      .setName("Corner radius")
      .addSlider((s) =>
        s
          .setLimits(0, 32, 2)
          .setValue(this.config.cornerRadius)
          .setDynamicTooltip()
          .onChange((val) => {
            this.config.cornerRadius = val;
            this.renderSvg();
          })
      );

    new Setting(contentEl)
      .setName("Line thickness")
      .addSlider((s) =>
        s
          .setLimits(1, 8, 1)
          .setValue(this.config.lineWidth)
          .setDynamicTooltip()
          .onChange((val) => {
            this.config.lineWidth = val;
            this.renderSvg();
          })
      );

    new Setting(contentEl)
      .setName("Snap to grid (10px)")
      .addToggle((t) =>
        t.setValue(this.config.snapToGrid).onChange((val) => {
          this.config.snapToGrid = val;
        })
      );

    new Setting(contentEl)
      .setName("Connector colour")
      .addText((t) =>
        t
          .setPlaceholder("#7c7cff")
          .setValue(this.config.color)
          .onChange((val) => {
            if (/^#[0-9a-fA-F]{3,8}$/.test(val.trim())) {
              this.config.color = val.trim();
              this.renderSvg();
            }
          })
      );

    this.svgEl = document.createElementNS(SVG_NS, "svg");
    this.svgEl.setAttribute("viewBox", "0 0 540 240");
    this.svgEl.classList.add("canvas-stash-connector-svg");
    contentEl.appendChild(this.svgEl);

    this.bindSvgEvents();
    this.renderSvg();

    const actions = contentEl.createDiv({ cls: "canvas-stash-modal-actions" });

    actions.createEl("button", { text: "Clear waypoints" }).addEventListener("click", () => {
      this.config.waypoints = [];
      this.renderSvg();
    });

    actions.createEl("button", { text: "Copy SVG path" }).addEventListener("click", () => {
      void (async () => {
        const pathD = buildConnectorPath(
          START_PT,
          END_PT,
          this.config.style,
          this.config.waypoints,
          this.config.cornerRadius
        );
        const res = await writeTextToClipboard(pathD);
        new Notice(res.ok ? "Copied SVG path." : `Copy failed: ${res.error ?? "unknown error"}`);
      })();
    });

    actions.createEl("button", { text: "Reset saved route" }).addEventListener("click", () => {
      void (async () => {
        await this.plugin.routeManager.deleteRoute(this.config.canvasPath, this.config.edgeId);
        new Notice("Removed saved route for this connector.");
        this.close();
      })();
    });

    const saveBtn = actions.createEl("button", { cls: "mod-cta", text: "Save route" });
    saveBtn.addEventListener("click", () => {
      void (async () => {
        await this.plugin.routeManager.saveRoute(this.config);
        new Notice("Saved connector route locally.");
        this.close();
      })();
    });
  }

  private bindSvgEvents(): void {
    const svg = this.svgEl;
    if (!svg) return;

    const toLocal = (ev: MouseEvent): Waypoint => {
      const rect = svg.getBoundingClientRect();
      const raw = {
        x: Math.round(((ev.clientX - rect.left) / rect.width) * 540),
        y: Math.round(((ev.clientY - rect.top) / rect.height) * 240),
      };
      return this.config.snapToGrid ? snapPointToGrid(raw, 10) : raw;
    };

    svg.addEventListener("pointermove", (ev) => {
      if (this.draggingIndex === null) return;
      const pt = toLocal(ev);
      this.config.waypoints[this.draggingIndex] = pt;
      this.renderSvg();
    });

    svg.addEventListener("pointerup", () => {
      this.draggingIndex = null;
    });

    svg.addEventListener("pointerleave", () => {
      this.draggingIndex = null;
    });

    svg.addEventListener("click", (ev) => {
      if (ev.target !== svg) return;
      const pt = toLocal(ev);
      this.config.waypoints.push(pt);
      this.renderSvg();
    });
  }

  private renderSvg(): void {
    const svg = this.svgEl;
    if (!svg) return;
    while (svg.firstChild) {
      svg.removeChild(svg.firstChild);
    }

    // Subtle background dot grid
    for (let x = 20; x < 540; x += 20) {
      for (let y = 20; y < 240; y += 20) {
        const dot = document.createElementNS(SVG_NS, "circle");
        dot.setAttribute("cx", String(x));
        dot.setAttribute("cy", String(y));
        dot.setAttribute("r", "1");
        dot.setAttribute("fill", "var(--background-modifier-border)");
        svg.appendChild(dot);
      }
    }

    // Connector path
    const pathEl = document.createElementNS(SVG_NS, "path");
    const d = buildConnectorPath(
      START_PT,
      END_PT,
      this.config.style,
      this.config.waypoints,
      this.config.cornerRadius
    );
    pathEl.setAttribute("d", d);
    pathEl.setAttribute("fill", "none");
    pathEl.setAttribute("stroke", this.config.color);
    pathEl.setAttribute("stroke-width", String(this.config.lineWidth));
    pathEl.setAttribute("stroke-linecap", "round");
    pathEl.setAttribute("stroke-linejoin", "round");
    svg.appendChild(pathEl);

    // Start & End simulated card anchors
    this.drawNodeBox(svg, START_PT.x - 42, START_PT.y - 18, "Card A");
    this.drawNodeBox(svg, END_PT.x, END_PT.y - 18, "Card B");

    // Draggable intermediate anchor handles when visible
    if (this.config.anchorVisibility === "visible") {
      this.config.waypoints.forEach((wp, index) => {
        const handle = document.createElementNS(SVG_NS, "circle");
        handle.setAttribute("cx", String(wp.x));
        handle.setAttribute("cy", String(wp.y));
        handle.setAttribute("r", "6");
        handle.setAttribute("fill", "var(--background-primary)");
        handle.setAttribute("stroke", this.config.color);
        handle.setAttribute("stroke-width", "2");
        handle.classList.add("canvas-stash-waypoint-handle");

        handle.addEventListener("pointerdown", (ev) => {
          ev.stopPropagation();
          this.draggingIndex = index;
        });

        handle.addEventListener("dblclick", (ev) => {
          ev.stopPropagation();
          this.config.waypoints.splice(index, 1);
          this.renderSvg();
        });

        svg.appendChild(handle);
      });
    }
  }

  private drawNodeBox(svg: SVGSVGElement, x: number, y: number, label: string): void {
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", String(x));
    rect.setAttribute("y", String(y));
    rect.setAttribute("width", "42");
    rect.setAttribute("height", "36");
    rect.setAttribute("rx", "6");
    rect.setAttribute("fill", "var(--background-secondary)");
    rect.setAttribute("stroke", "var(--background-modifier-border)");
    svg.appendChild(rect);

    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("x", String(x + 21));
    text.setAttribute("y", String(y + 22));
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("font-size", "9");
    text.setAttribute("fill", "var(--text-normal)");
    text.textContent = label;
    svg.appendChild(text);
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
