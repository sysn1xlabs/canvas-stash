import type { CopyFormat } from "../clipboard/clipboard-types";
import type { AnchorVisibility, RoutingStyle } from "../connectors/connector-types";

export interface CanvasStashSettings {
  defaultCopyFormat: CopyFormat;
  showContextMenu: boolean;
  showNotices: boolean;
  multiCardSeparator: string;
  historyEnabled: boolean;
  maxHistoryEntries: number;
  ignoreDuplicateHistory: boolean;
  excludeSensitiveContent: boolean;
  enableAdvancedCanvasIntegration: boolean;
  defaultRoutingStyle: RoutingStyle;
  defaultAnchorVisibility: AnchorVisibility;
  connectorSnapToGrid: boolean;
}

export const DEFAULT_SETTINGS: CanvasStashSettings = {
  defaultCopyFormat: "markdown",
  showContextMenu: true,
  showNotices: true,
  multiCardSeparator: "\n\n---\n\n",
  historyEnabled: true,
  maxHistoryEntries: 50,
  ignoreDuplicateHistory: true,
  excludeSensitiveContent: true,
  enableAdvancedCanvasIntegration: true,
  defaultRoutingStyle: "rounded-orthogonal",
  defaultAnchorVisibility: "visible",
  connectorSnapToGrid: true,
};

export function mergeSettings(
  loaded: Partial<CanvasStashSettings> | null | undefined
): CanvasStashSettings {
  if (!loaded || typeof loaded !== "object") {
    return { ...DEFAULT_SETTINGS };
  }

  const validFormats: CopyFormat[] = [
    "markdown",
    "plain",
    "title",
    "body",
    "url",
    "wikilink",
  ];

  const validRoutingStyles: RoutingStyle[] = [
    "straight",
    "curved",
    "orthogonal",
    "rounded-orthogonal",
    "custom",
  ];

  const maxEntries =
    typeof loaded.maxHistoryEntries === "number" && Number.isFinite(loaded.maxHistoryEntries)
      ? Math.max(10, Math.min(500, Math.floor(loaded.maxHistoryEntries)))
      : DEFAULT_SETTINGS.maxHistoryEntries;

  return {
    defaultCopyFormat:
      loaded.defaultCopyFormat && validFormats.includes(loaded.defaultCopyFormat)
        ? loaded.defaultCopyFormat
        : DEFAULT_SETTINGS.defaultCopyFormat,
    showContextMenu:
      typeof loaded.showContextMenu === "boolean"
        ? loaded.showContextMenu
        : DEFAULT_SETTINGS.showContextMenu,
    showNotices:
      typeof loaded.showNotices === "boolean"
        ? loaded.showNotices
        : DEFAULT_SETTINGS.showNotices,
    multiCardSeparator:
      typeof loaded.multiCardSeparator === "string"
        ? loaded.multiCardSeparator
        : DEFAULT_SETTINGS.multiCardSeparator,
    historyEnabled:
      typeof loaded.historyEnabled === "boolean"
        ? loaded.historyEnabled
        : DEFAULT_SETTINGS.historyEnabled,
    maxHistoryEntries: maxEntries,
    ignoreDuplicateHistory:
      typeof loaded.ignoreDuplicateHistory === "boolean"
        ? loaded.ignoreDuplicateHistory
        : DEFAULT_SETTINGS.ignoreDuplicateHistory,
    excludeSensitiveContent:
      typeof loaded.excludeSensitiveContent === "boolean"
        ? loaded.excludeSensitiveContent
        : DEFAULT_SETTINGS.excludeSensitiveContent,
    enableAdvancedCanvasIntegration:
      typeof loaded.enableAdvancedCanvasIntegration === "boolean"
        ? loaded.enableAdvancedCanvasIntegration
        : DEFAULT_SETTINGS.enableAdvancedCanvasIntegration,
    defaultRoutingStyle:
      loaded.defaultRoutingStyle && validRoutingStyles.includes(loaded.defaultRoutingStyle)
        ? loaded.defaultRoutingStyle
        : DEFAULT_SETTINGS.defaultRoutingStyle,
    defaultAnchorVisibility:
      loaded.defaultAnchorVisibility === "hidden" ? "hidden" : "visible",
    connectorSnapToGrid:
      typeof loaded.connectorSnapToGrid === "boolean"
        ? loaded.connectorSnapToGrid
        : DEFAULT_SETTINGS.connectorSnapToGrid,
  };
}
