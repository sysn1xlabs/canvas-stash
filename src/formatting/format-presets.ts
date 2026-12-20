import { formatJson } from "./json-tools";
import {
  cleanupMarkdown,
  removeExcessWhitespace,
  stripFormatting,
  toChecklist,
  wrapCodeBlock,
} from "./text-tools";

export interface FormatPreset {
  id: string;
  name: string;
  description: string;
  prefix?: string;
  suffix?: string;
  stripMarkdown?: boolean;
  builtIn?: boolean;
  transform?: (input: string) => string;
}

export interface CustomPresetRecord {
  id: string;
  name: string;
  description: string;
  prefix: string;
  suffix: string;
  stripMarkdown: boolean;
}

export const BUILT_IN_PRESETS: FormatPreset[] = [
  {
    id: "preset-email",
    name: "Email",
    description: "Clean plain-text structure ready to paste into an email client.",
    builtIn: true,
    transform: (input) => `Subject: \n\n${stripFormatting(input)}\n\nBest regards,`,
  },
  {
    id: "preset-message",
    name: "Professional message",
    description: "Concise, clean plain text without Markdown symbols.",
    builtIn: true,
    transform: (input) => removeExcessWhitespace(stripFormatting(input)),
  },
  {
    id: "preset-ai-prompt",
    name: "AI prompt",
    description: "Structured prompt wrapper with cleaned spacing.",
    builtIn: true,
    transform: (input) =>
      `# Task\n${cleanupMarkdown(input)}\n\n# Constraints\n- Be clear and concise.`,
  },
  {
    id: "preset-code",
    name: "Code",
    description: "Wraps content in a fenced code block.",
    builtIn: true,
    transform: (input) => wrapCodeBlock(input),
  },
  {
    id: "preset-json",
    name: "JSON",
    description: "Validates and pretty-prints JSON with 2-space indentation.",
    builtIn: true,
    transform: (input) => {
      const res = formatJson(input, 2);
      return res.valid && res.formatted ? res.formatted : input;
    },
  },
  {
    id: "preset-markdown",
    name: "Markdown document",
    description: "Normalizes headings, list markers, and blank lines.",
    builtIn: true,
    transform: (input) => cleanupMarkdown(input),
  },
  {
    id: "preset-checklist",
    name: "Checklist",
    description: "Converts lines into Markdown task list items.",
    builtIn: true,
    transform: (input) => toChecklist(input),
  },
  {
    id: "preset-meeting-notes",
    name: "Meeting notes",
    description: "Formats content under a Meeting Notes header with action items.",
    builtIn: true,
    transform: (input) =>
      `## Meeting Notes\n\n${cleanupMarkdown(input)}\n\n### Action Items\n- [ ] `,
  },
  {
    id: "preset-plain",
    name: "Plain text",
    description: "Strips Markdown formatting cleanly.",
    builtIn: true,
    transform: (input) => stripFormatting(input),
  },
];

export function applyPreset(preset: FormatPreset, input: string): string {
  if (preset.transform) {
    return preset.transform(input);
  }
  const body = preset.stripMarkdown ? stripFormatting(input) : input;
  return `${preset.prefix ?? ""}${body}${preset.suffix ?? ""}`;
}

export function normalizeCustomPresets(raw: unknown): CustomPresetRecord[] {
  if (!Array.isArray(raw)) return [];
  const results: CustomPresetRecord[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const name = typeof obj.name === "string" ? obj.name.trim() : "";
    if (!name) continue;
    results.push({
      id:
        typeof obj.id === "string" && obj.id.trim()
          ? obj.id.trim()
          : `preset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      description: typeof obj.description === "string" ? obj.description.trim() : "Custom preset",
      prefix: typeof obj.prefix === "string" ? obj.prefix : "",
      suffix: typeof obj.suffix === "string" ? obj.suffix : "",
      stripMarkdown: typeof obj.stripMarkdown === "boolean" ? obj.stripMarkdown : false,
    });
  }
  return results;
}

export function getAllPresets(customPresets: CustomPresetRecord[]): FormatPreset[] {
  const custom: FormatPreset[] = customPresets.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    prefix: p.prefix,
    suffix: p.suffix,
    stripMarkdown: p.stripMarkdown,
    builtIn: false,
  }));
  return [...BUILT_IN_PRESETS, ...custom];
}
