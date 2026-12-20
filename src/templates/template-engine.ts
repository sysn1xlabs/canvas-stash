import type { TemplateContext } from "./template-types";

const VARIABLE_TOKEN_REGEX = /\{\{\s*(date|time|title|clipboard|selection)\s*\}\}/gi;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatLocalTime(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/**
 * Returns true if the template uses the {{clipboard}} variable.
 * Lets callers read the clipboard only on demand during explicit user action.
 */
export function templateUsesClipboard(template: string): boolean {
  return /\{\{\s*clipboard\s*\}\}/i.test(template);
}

/**
 * Deterministically expands supported template variables without executing code.
 * Supported variables: {{date}}, {{time}}, {{title}}, {{clipboard}}, {{selection}}.
 */
export function expandTemplate(
  template: string,
  context: TemplateContext = {}
): string {
  const now = context.now ?? new Date();
  const values: Record<string, string> = {
    date: formatLocalDate(now),
    time: formatLocalTime(now),
    title: context.title ?? "",
    clipboard: context.clipboard ?? "",
    selection: context.selection ?? "",
  };

  return template.replace(VARIABLE_TOKEN_REGEX, (_match, rawKey: string) => {
    const key = rawKey.toLowerCase();
    return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : "";
  });
}

export const SUPPORTED_TEMPLATE_VARIABLES = [
  { token: "{{date}}", description: "Current date (YYYY-MM-DD)" },
  { token: "{{time}}", description: "Current time (HH:MM)" },
  { token: "{{title}}", description: "Active Canvas or note title" },
  { token: "{{clipboard}}", description: "Current clipboard text (read on demand only)" },
  { token: "{{selection}}", description: "Selected card or editor text" },
];
