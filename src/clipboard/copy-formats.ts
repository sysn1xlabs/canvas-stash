import type { CopyFormat, ExtractedNodeContent } from "./clipboard-types";

const URL_REGEX = /https?:\/\/[^\s)>"']+/i;

/**
 * Strips common Markdown syntax to produce clean plain text while preserving
 * line breaks, Unicode characters, and meaningful content.
 */
export function markdownToPlainText(input: string): string {
  if (!input) return "";

  let output = input.replace(/\r\n/g, "\n");

  // Unwrap fenced code blocks while keeping inner code content.
  output = output.replace(/^```[^\n]*\n?([\s\S]*?)^```[ \t]*$/gm, "$1");

  // Replace inline images ![alt](url) -> alt (or url if alt empty).
  output = output.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt: string, url: string) =>
    alt.trim() ? alt.trim() : url.trim()
  );

  // Replace Markdown links [text](url) -> text.
  output = output.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

  // Replace Obsidian wikilinks [[target|alias]] -> alias, [[target]] -> target.
  output = output.replace(/!?\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2");
  output = output.replace(/!?\[\[([^\]]+)\]\]/g, "$1");

  // Strip ATX headings (# Heading -> Heading).
  output = output.replace(/^[ \t]*#{1,6}[ \t]+/gm, "");

  // Strip blockquotes (> quote -> quote).
  output = output.replace(/^[ \t]*>+[ \t]?/gm, "");

  // Strip horizontal rules.
  output = output.replace(/^[ \t]*([-*_])(?:[ \t]*\1){2,}[ \t]*$/gm, "");

  // Convert task list checkboxes to readable prefix.
  output = output.replace(/^([ \t]*)[-*+][ \t]+\[([ xX])\][ \t]+/gm, "$1[$2] ");

  // Strip unordered list markers.
  output = output.replace(/^([ \t]*)[-*+][ \t]+/gm, "$1");

  // Strip inline formatting markers carefully.
  output = output.replace(/\*\*\*([^*]+)\*\*\*/g, "$1");
  output = output.replace(/\*\*([^*]+)\*\*/g, "$1");
  output = output.replace(/__([^_]+)__/g, "$1");
  output = output.replace(/~~([^~]+)~~/g, "$1");
  output = output.replace(/`([^`]+)`/g, "$1");
  output = output.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?;:]|$)/g, "$1$2");
  output = output.replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?;:]|$)/g, "$1$2");

  // Collapse 3+ consecutive newlines to 2 and trim trailing spaces per line.
  output = output
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return output;
}

/**
 * Extracts a card's title (first Markdown heading line or first non-empty line).
 */
export function extractTitle(content: ExtractedNodeContent): string {
  if (content.type === "group" && content.label) {
    return content.label.trim();
  }
  if (content.type === "link" && content.url) {
    return content.url.trim();
  }
  if (content.type === "file" && content.filePath) {
    const fileName = content.filePath.split("/").pop() ?? content.filePath;
    return fileName.replace(/\.[^.]+$/, "");
  }

  const lines = content.rawText.replace(/\r\n/g, "\n").split("\n");
  const firstHeading = lines.find((line) => /^[ \t]*#{1,6}[ \t]+\S/.test(line));
  if (firstHeading) {
    return firstHeading.replace(/^[ \t]*#{1,6}[ \t]+/, "").trim();
  }

  const firstNonEmpty = lines.find((line) => line.trim().length > 0);
  return firstNonEmpty ? firstNonEmpty.trim() : "";
}

/**
 * Extracts a card's body excluding the title line.
 */
export function extractBody(content: ExtractedNodeContent): string {
  if (content.type === "file" || content.type === "link") {
    return "";
  }

  const lines = content.rawText.replace(/\r\n/g, "\n").split("\n");
  let titleIndex = lines.findIndex((line) => /^[ \t]*#{1,6}[ \t]+\S/.test(line));
  if (titleIndex === -1) {
    titleIndex = lines.findIndex((line) => line.trim().length > 0);
  }
  if (titleIndex === -1) {
    return "";
  }

  const remaining = lines.slice(titleIndex + 1).join("\n").trim();
  return remaining;
}

/**
 * Extracts a URL from a link node or the first URL present in text content.
 */
export function extractUrl(content: ExtractedNodeContent): string {
  if (content.url && content.url.trim().length > 0) {
    return content.url.trim();
  }
  const match = content.rawText.match(URL_REGEX);
  return match ? match[0] : "";
}

/**
 * Builds an Obsidian wikilink representation for a node.
 */
export function buildWikilink(content: ExtractedNodeContent): string {
  if (content.type === "file" && content.filePath) {
    const target = content.filePath.replace(/\.md$/i, "");
    const subpath = content.subpath ?? "";
    return `[[${target}${subpath}]]`;
  }
  if (content.canvasBasename && content.id) {
    return `[[${content.canvasBasename}#${content.id}]]`;
  }
  return "";
}

/**
 * Formats a single extracted node according to the requested CopyFormat.
 */
export function formatNodeContent(
  content: ExtractedNodeContent,
  format: CopyFormat
): string {
  switch (format) {
    case "markdown":
      if (content.type === "file" && content.filePath) {
        return buildWikilink(content);
      }
      if (content.type === "link" && content.url) {
        return content.url;
      }
      if (content.type === "group") {
        return content.label ?? "";
      }
      return content.rawText.trim();

    case "plain":
      if (content.type === "file" && content.filePath) {
        return `${content.filePath}${content.subpath ?? ""}`;
      }
      if (content.type === "link" && content.url) {
        return content.url;
      }
      if (content.type === "group") {
        return (content.label ?? "").trim();
      }
      return markdownToPlainText(content.rawText);

    case "title":
      return extractTitle(content);

    case "body":
      return extractBody(content);

    case "url":
      return extractUrl(content);

    case "wikilink":
      return buildWikilink(content);
  }
}

/**
 * Joins formatted outputs for one or more nodes, skipping empty entries.
 */
export function formatMultipleNodes(
  contents: ExtractedNodeContent[],
  format: CopyFormat,
  separator: string
): string {
  const formatted = contents
    .map((item) => formatNodeContent(item, format))
    .filter((value) => value.length > 0);

  return formatted.join(separator);
}
