import { Notice } from "obsidian";
import { writeTextToClipboard } from "../clipboard/clipboard-service";
import type { CopyFormat, CopyResult } from "../clipboard/clipboard-types";
import { formatMultipleNodes } from "../clipboard/copy-formats";
import type { CanvasStashSettings } from "../settings/settings";
import type { CanvasNodeLike } from "../types";
import { extractNodeContent } from "./node-content";
import { normalizeNodes } from "./selection-manager";

const FORMAT_LABELS: Record<CopyFormat, string> = {
  markdown: "Markdown",
  plain: "plain text",
  title: "title",
  body: "body",
  url: "URL",
  wikilink: "wikilink",
};

/**
 * Copies content from one or more Canvas nodes in the specified format
 * and displays a concise user notice when enabled.
 */
export async function copyNodes(
  target: CanvasNodeLike | CanvasNodeLike[] | Set<CanvasNodeLike>,
  format: CopyFormat,
  settings: CanvasStashSettings,
  canvasBasename?: string,
  onCopied?: (text: string, format: CopyFormat, itemCount: number) => void | Promise<void>
): Promise<CopyResult> {
  const nodes = normalizeNodes(target);
  if (nodes.length === 0) {
    if (settings.showNotices) {
      new Notice("No Canvas card selected.");
    }
    return {
      ok: false,
      copiedText: "",
      itemCount: 0,
      format,
      error: "No Canvas card selected.",
    };
  }

  const extracted = nodes.map((node) => extractNodeContent(node, canvasBasename));
  const copiedText = formatMultipleNodes(
    extracted,
    format,
    settings.multiCardSeparator
  );

  if (!copiedText) {
    const label = FORMAT_LABELS[format];
    if (settings.showNotices) {
      new Notice(`No ${label} found to copy.`);
    }
    return {
      ok: false,
      copiedText: "",
      itemCount: nodes.length,
      format,
      error: `No ${label} found to copy.`,
    };
  }

  const writeResult = await writeTextToClipboard(copiedText);
  if (!writeResult.ok) {
    new Notice(`CanvasStash: Failed to copy (${writeResult.error ?? "unknown error"}).`);
    return {
      ok: false,
      copiedText: "",
      itemCount: nodes.length,
      format,
      error: writeResult.error,
    };
  }

  if (onCopied) {
    await onCopied(copiedText, format, nodes.length);
  }

  if (settings.showNotices) {
    const label = FORMAT_LABELS[format];
    const cardText = nodes.length === 1 ? "card" : `${nodes.length} cards`;
    new Notice(`Copied ${cardText} as ${label}.`);
  }

  return {
    ok: true,
    copiedText,
    itemCount: nodes.length,
    format,
  };
}
