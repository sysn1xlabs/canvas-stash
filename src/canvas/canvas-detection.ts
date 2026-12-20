import type { App } from "obsidian";
import { ItemView } from "obsidian";
import type { CanvasNodeLike, CanvasViewLike } from "../types";

/**
 * Safely retrieves the currently active Canvas view without hard-depending
 * on undocumented Obsidian Canvas class definitions.
 */
export function getActiveCanvasView(app: App): CanvasViewLike | null {
  const activeView = app.workspace.getActiveViewOfType(ItemView);
  if (!activeView || activeView.getViewType() !== "canvas") {
    return null;
  }
  return activeView;
}

/**
 * Safely returns the currently selected Canvas nodes from the active Canvas view.
 */
export function getSelectedCanvasNodes(view: CanvasViewLike | null): CanvasNodeLike[] {
  if (!view?.canvas?.selection) {
    return [];
  }

  const selection = view.canvas.selection;
  if (selection instanceof Set) {
    return Array.from(selection);
  }

  return [];
}

/**
 * Returns the active Canvas file basename (without extension) if available.
 */
export function getCanvasBasename(view: CanvasViewLike | null): string | undefined {
  if (!view?.file) {
    return undefined;
  }
  if (typeof view.file.basename === "string" && view.file.basename.length > 0) {
    return view.file.basename;
  }
  if (typeof view.file.path === "string" && view.file.path.length > 0) {
    const fileName = view.file.path.split("/").pop() ?? view.file.path;
    return fileName.replace(/\.canvas$/i, "");
  }
  return undefined;
}
