import type { App } from "obsidian";
import type { CanvasNodeLike } from "../types";

export const ADVANCED_CANVAS_PLUGIN_ID = "advanced-canvas";

export interface AdvancedCanvasStatus {
  installed: boolean;
  enabled: boolean;
  version?: string;
}

interface ObsidianPluginsInternal {
  manifests?: Record<string, { version?: string }>;
  plugins?: Record<string, unknown>;
  enabledPlugins?: Set<string>;
}

function getInternalPlugins(app: App): ObsidianPluginsInternal | null {
  const anyApp = app as unknown as { plugins?: ObsidianPluginsInternal };
  return anyApp?.plugins && typeof anyApp.plugins === "object" ? anyApp.plugins : null;
}

/**
 * Safely detects whether Advanced Canvas is installed and enabled.
 * Never throws and never requires Advanced Canvas as a dependency.
 */
export function detectAdvancedCanvas(app: App): AdvancedCanvasStatus {
  const internal = getInternalPlugins(app);
  if (!internal) {
    return { installed: false, enabled: false };
  }

  const manifest = internal.manifests?.[ADVANCED_CANVAS_PLUGIN_ID];
  const installed = Boolean(manifest) || Boolean(internal.plugins?.[ADVANCED_CANVAS_PLUGIN_ID]);
  const enabled =
    (internal.enabledPlugins instanceof Set &&
      internal.enabledPlugins.has(ADVANCED_CANVAS_PLUGIN_ID)) ||
    Boolean(internal.plugins?.[ADVANCED_CANVAS_PLUGIN_ID]);

  return {
    installed,
    enabled,
    version: typeof manifest?.version === "string" ? manifest.version : undefined,
  };
}

/**
 * Returns true only when Advanced Canvas integration is enabled in settings
 * AND Advanced Canvas itself is installed and enabled in Obsidian.
 */
export function isAdvancedCanvasIntegrationActive(
  app: App,
  integrationEnabled: boolean
): boolean {
  if (!integrationEnabled) return false;
  const status = detectAdvancedCanvas(app);
  return status.installed && status.enabled;
}

/**
 * Builds an Advanced Canvas compatible single-node embed wikilink:
 * ![[canvas-file-name#node-id]]
 */
export function buildNodeEmbedWikilink(
  canvasBasename: string | undefined,
  node: CanvasNodeLike
): string {
  const id =
    typeof node.id === "string" && node.id.trim().length > 0
      ? node.id.trim()
      : typeof node.getData === "function"
        ? String(node.getData()?.id ?? "").trim()
        : "";

  if (!canvasBasename || !id) {
    return "";
  }
  return `![[${canvasBasename}#${id}]]`;
}

/**
 * Safely reads optional Advanced Canvas node style attributes without mutating node data.
 */
export function readOptionalNodeShape(node: CanvasNodeLike): string | undefined {
  try {
    const data =
      typeof node.getData === "function"
        ? (node.getData() as Record<string, unknown> | undefined)
        : (node.unknownData as Record<string, unknown> | undefined);
    const styleAttrs = data?.styleAttributes;
    if (styleAttrs && typeof styleAttrs === "object") {
      const shape = (styleAttrs as Record<string, unknown>).shape;
      if (typeof shape === "string" && shape.trim().length > 0) {
        return shape.trim();
      }
    }
  } catch {
    // Ignore unexpected node shapes safely.
  }
  return undefined;
}
