import {
  SNIPPET_SCHEMA_VERSION,
  type Snippet,
  type SnippetFormat,
  type SnippetStoreData,
} from "./snippet-types";

const VALID_FORMATS: SnippetFormat[] = [
  "markdown",
  "plain",
  "code",
  "prompt",
  "url",
];

export function createSnippetId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `snip_${crypto.randomUUID()}`;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `snip_${Date.now().toString(36)}_${rand}`;
}

export function createEmptySnippetStore(): SnippetStoreData {
  return {
    schemaVersion: SNIPPET_SCHEMA_VERSION,
    snippets: [],
  };
}

export function normalizeTags(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of raw) {
      if (typeof item !== "string") continue;
      const cleaned = item.trim().replace(/^#/, "").toLowerCase();
      if (cleaned && !seen.has(cleaned)) {
        seen.add(cleaned);
        result.push(cleaned);
      }
    }
    return result;
  }
  if (typeof raw === "string") {
    return normalizeTags(raw.split(","));
  }
  return [];
}

export function parseTagsInput(input: string): string[] {
  return normalizeTags(input.split(","));
}

export function normalizeSnippet(raw: unknown): Snippet | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const content = typeof obj.content === "string" ? obj.content : "";
  const name = typeof obj.name === "string" ? obj.name.trim() : "";

  if (!name && !content.trim()) {
    return null;
  }

  const now = new Date().toISOString();
  const format =
    typeof obj.format === "string" &&
    VALID_FORMATS.includes(obj.format as SnippetFormat)
      ? (obj.format as SnippetFormat)
      : "markdown";

  return {
    id:
      typeof obj.id === "string" && obj.id.trim().length > 0
        ? obj.id.trim()
        : createSnippetId(),
    name: name || deriveSnippetName(content),
    content,
    format,
    category:
      typeof obj.category === "string" && obj.category.trim().length > 0
        ? obj.category.trim()
        : "General",
    tags: normalizeTags(obj.tags),
    favorite: typeof obj.favorite === "boolean" ? obj.favorite : false,
    pinned: typeof obj.pinned === "boolean" ? obj.pinned : false,
    description:
      typeof obj.description === "string" && obj.description.trim().length > 0
        ? obj.description.trim()
        : undefined,
    createdAt:
      typeof obj.createdAt === "string" && obj.createdAt.length > 0
        ? obj.createdAt
        : now,
    updatedAt:
      typeof obj.updatedAt === "string" && obj.updatedAt.length > 0
        ? obj.updatedAt
        : now,
  };
}

export function deriveSnippetName(content: string): string {
  const firstLine = content
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/^#{1,6}\s+/, "").trim())
    .find((line) => line.length > 0);

  if (!firstLine) {
    return "Untitled snippet";
  }
  return firstLine.length > 60 ? `${firstLine.slice(0, 57).trimEnd()}...` : firstLine;
}

export function normalizeSnippetStore(raw: unknown): SnippetStoreData {
  if (!raw || typeof raw !== "object") {
    return createEmptySnippetStore();
  }
  const obj = raw as Record<string, unknown>;
  const list = Array.isArray(obj.snippets) ? obj.snippets : [];
  const snippets: Snippet[] = [];
  const seenIds = new Set<string>();

  for (const item of list) {
    const snippet = normalizeSnippet(item);
    if (!snippet) continue;
    if (seenIds.has(snippet.id)) {
      snippet.id = createSnippetId();
    }
    seenIds.add(snippet.id);
    snippets.push(snippet);
  }

  return {
    schemaVersion: SNIPPET_SCHEMA_VERSION,
    snippets,
  };
}

export function serializeSnippetExport(snippets: Snippet[]): string {
  const payload: SnippetStoreData = {
    schemaVersion: SNIPPET_SCHEMA_VERSION,
    snippets,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseSnippetImport(
  jsonText: string
): { snippets: Snippet[]; skipped: number; error?: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    return {
      snippets: [],
      skipped: 0,
      error: err instanceof Error ? err.message : "Invalid JSON.",
    };
  }

  let rawList: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (
    parsed &&
    typeof parsed === "object" &&
    Array.isArray((parsed as Record<string, unknown>).snippets)
  ) {
    rawList = (parsed as Record<string, unknown>).snippets as unknown[];
  }

  if (!rawList) {
    return {
      snippets: [],
      skipped: 0,
      error: "Expected a JSON array of snippets or an object with a 'snippets' array.",
    };
  }

  const snippets: Snippet[] = [];
  let skipped = 0;

  for (const item of rawList) {
    const normalized = normalizeSnippet(item);
    if (!normalized) {
      skipped += 1;
      continue;
    }
    // Always assign a fresh ID on import so existing IDs are never clobbered.
    normalized.id = createSnippetId();
    snippets.push(normalized);
  }

  return { snippets, skipped };
}
