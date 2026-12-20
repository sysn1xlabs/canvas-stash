import { markdownToPlainText } from "../clipboard/copy-formats";

export function normalizeLineEndings(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

export function removeExcessWhitespace(text: string): string {
  return normalizeLineEndings(text)
    .split("\n")
    .map((line) => line.trim().replace(/[ \t]{2,}/g, " "))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function removeDuplicateBlankLines(text: string): string {
  return normalizeLineEndings(text)
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function cleanupMarkdown(text: string): string {
  let out = normalizeLineEndings(text);
  // Ensure headings have a single space after #.
  out = out.replace(/^(#{1,6})([^\s#])/gm, "$1 $2");
  // Normalize unordered list markers to "- ".
  out = out.replace(/^([ \t]*)[*+][ \t]+/gm, "$1- ");
  // Trim trailing whitespace and collapse excessive blank lines.
  return removeDuplicateBlankLines(out);
}

export function toUpperCase(text: string): string {
  return text.toUpperCase();
}

export function toLowerCase(text: string): string {
  return text.toLowerCase();
}

const SMALL_WORDS = new Set([
  "a",
  "an",
  "and",
  "as",
  "at",
  "but",
  "by",
  "for",
  "in",
  "nor",
  "of",
  "on",
  "or",
  "so",
  "the",
  "to",
  "up",
  "yet",
]);

export function toTitleCase(text: string): string {
  return normalizeLineEndings(text)
    .split("\n")
    .map((line) => {
      const words = line.split(/(\s+)/);
      let wordIndex = 0;
      const totalWords = words.filter((w) => w.trim().length > 0).length;
      return words
        .map((token) => {
          if (!token.trim()) return token;
          const lower = token.toLowerCase();
          const isEdge = wordIndex === 0 || wordIndex === totalWords - 1;
          wordIndex += 1;
          if (!isEdge && SMALL_WORDS.has(lower)) {
            return lower;
          }
          return lower.charAt(0).toUpperCase() + lower.slice(1);
        })
        .join("");
    })
    .join("\n");
}

export function listToCsv(text: string): string {
  const items = normalizeLineEndings(text)
    .split("\n")
    .map((line) =>
      line
        .replace(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+(?:\[[ xX]\][ \t]+)?/, "")
        .trim()
    )
    .filter((line) => line.length > 0);
  return items.join(", ");
}

export function csvToList(text: string, marker = "-"): string {
  const items = text
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  return items.map((item) => `${marker} ${item}`).join("\n");
}

export function toUnorderedList(text: string): string {
  return transformLines(text, (line) => {
    const cleaned = line.replace(/^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, "").trim();
    return cleaned ? `- ${cleaned}` : "";
  });
}

export function toOrderedList(text: string): string {
  let index = 0;
  return transformLines(text, (line) => {
    const cleaned = line.replace(/^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, "").trim();
    if (!cleaned) return "";
    index += 1;
    return `${index}. ${cleaned}`;
  });
}

export function toChecklist(text: string): string {
  return transformLines(text, (line) => {
    const cleaned = line.replace(/^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, "").trim();
    return cleaned ? `- [ ] ${cleaned}` : "";
  });
}

export function toBlockquote(text: string): string {
  return normalizeLineEndings(text)
    .split("\n")
    .map((line) => (line.trim() ? `> ${line}` : ">"))
    .join("\n");
}

export function wrapBold(text: string): string {
  return text.trim() ? `**${text.trim()}**` : text;
}

export function wrapItalic(text: string): string {
  return text.trim() ? `*${text.trim()}*` : text;
}

export function wrapStrikethrough(text: string): string {
  return text.trim() ? `~~${text.trim()}~~` : text;
}

export function wrapInlineCode(text: string): string {
  return text.trim() ? `\`${text.trim()}\`` : text;
}

export function wrapCodeBlock(text: string, language = ""): string {
  const clean = normalizeLineEndings(text).trimEnd();
  return `\`\`\`${language.trim()}\n${clean}\n\`\`\``;
}

export function formatAsHeading(text: string, level = 2): string {
  const clamped = Math.max(1, Math.min(6, level));
  const prefix = "#".repeat(clamped);
  const lines = normalizeLineEndings(text).split("\n");
  if (lines.length === 0) return "";
  lines[0] = `${prefix} ${lines[0].replace(/^#{1,6}\s+/, "").trim()}`;
  return lines.join("\n");
}

export function formatAsLink(text: string): string {
  const trimmed = text.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return `[Link](${trimmed})`;
  }
  return `[${trimmed || "Link text"}](https://)`;
}

export function appendDivider(text: string): string {
  const clean = text.trimEnd();
  return clean ? `${clean}\n\n---\n` : "---\n";
}

export function normalizeIndentation(text: string, spaces = 2): string {
  const indent = " ".repeat(Math.max(1, spaces));
  return normalizeLineEndings(text)
    .split("\n")
    .map((line) => line.replace(/\t/g, indent).trimEnd())
    .join("\n");
}

export function stripFormatting(text: string): string {
  return markdownToPlainText(text);
}

function transformLines(text: string, mapper: (line: string) => string): string {
  return normalizeLineEndings(text)
    .split("\n")
    .map(mapper)
    .filter((line) => line.length > 0)
    .join("\n");
}
