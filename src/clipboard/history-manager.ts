import {
  HISTORY_SCHEMA_VERSION,
  type ClipboardHistoryItem,
  type ClipboardHistoryOptions,
  type ClipboardHistoryStore,
  type HistorySource,
} from "./history-types";
import type { CopyFormat } from "./clipboard-types";

const SENSITIVE_PATTERNS: RegExp[] = [
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/,
  /\bsk-[A-Za-z0-9_-]{20,}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\b(?:password|passwd|api[_-]?key|secret|access[_-]?token)\s*[:=]\s*["']?[^\s"']{8,}/i,
];

export function createHistoryId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `hist_${crypto.randomUUID()}`;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `hist_${Date.now().toString(36)}_${rand}`;
}

export function looksSensitive(text: string): boolean {
  if (!text) return false;
  return SENSITIVE_PATTERNS.some((pattern) => pattern.test(text));
}

export function createEmptyHistoryStore(): ClipboardHistoryStore {
  return {
    schemaVersion: HISTORY_SCHEMA_VERSION,
    items: [],
  };
}

export function normalizeHistoryStore(raw: unknown): ClipboardHistoryStore {
  if (!raw || typeof raw !== "object") {
    return createEmptyHistoryStore();
  }
  const obj = raw as Record<string, unknown>;
  const list = Array.isArray(obj.items) ? obj.items : [];
  const items: ClipboardHistoryItem[] = [];
  const seenIds = new Set<string>();

  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const content = typeof item.content === "string" ? item.content : "";
    if (!content) continue;

    let id =
      typeof item.id === "string" && item.id.trim().length > 0
        ? item.id.trim()
        : createHistoryId();
    if (seenIds.has(id)) {
      id = createHistoryId();
    }
    seenIds.add(id);

    const source: HistorySource =
      item.source === "canvas" || item.source === "snippet" || item.source === "manual"
        ? item.source
        : "canvas";

    const format =
      typeof item.format === "string" ? (item.format as CopyFormat | "snippet" | "text") : "text";

    items.push({
      id,
      content,
      format,
      source,
      label: typeof item.label === "string" && item.label.trim() ? item.label.trim() : undefined,
      pinned: typeof item.pinned === "boolean" ? item.pinned : false,
      createdAt:
        typeof item.createdAt === "string" && item.createdAt.length > 0
          ? item.createdAt
          : new Date().toISOString(),
    });
  }

  return {
    schemaVersion: HISTORY_SCHEMA_VERSION,
    items,
  };
}

export type HistoryChangeListener = () => void;

export class HistoryManager {
  private store: ClipboardHistoryStore;
  private readonly persist: () => Promise<void>;
  private readonly getOptions: () => ClipboardHistoryOptions;
  private readonly listeners = new Set<HistoryChangeListener>();

  constructor(
    initialData: unknown,
    getOptions: () => ClipboardHistoryOptions,
    persist: () => Promise<void>
  ) {
    this.store = normalizeHistoryStore(initialData);
    this.getOptions = getOptions;
    this.persist = persist;
  }

  onChange(listener: HistoryChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private async commit(): Promise<void> {
    await this.persist();
    for (const listener of this.listeners) {
      listener();
    }
  }

  getData(): ClipboardHistoryStore {
    return this.store;
  }

  getAll(): ClipboardHistoryItem[] {
    return [...this.store.items];
  }

  getPrevious(): ClipboardHistoryItem | undefined {
    // Index 0 is most recent; index 1 is the previous item if present.
    return this.store.items[1] ?? this.store.items[0];
  }

  search(term = "", pinnedOnly = false): ClipboardHistoryItem[] {
    const q = term.trim().toLowerCase();
    const filtered = this.store.items.filter((item) => {
      if (pinnedOnly && !item.pinned) return false;
      if (!q) return true;
      return (
        item.content.toLowerCase().includes(q) ||
        (item.label ?? "").toLowerCase().includes(q) ||
        item.format.toLowerCase().includes(q)
      );
    });

    return filtered.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }

  async record(
    content: string,
    format: CopyFormat | "snippet" | "text",
    source: HistorySource,
    label?: string
  ): Promise<boolean> {
    const opts = this.getOptions();
    if (!opts.enabled || !content.trim()) {
      return false;
    }
    if (opts.excludeSensitive && looksSensitive(content)) {
      return false;
    }

    const now = new Date().toISOString();

    if (opts.ignoreDuplicates) {
      const existingIndex = this.store.items.findIndex((i) => i.content === content);
      if (existingIndex !== -1) {
        const [existing] = this.store.items.splice(existingIndex, 1);
        existing.createdAt = now;
        existing.format = format;
        existing.source = source;
        if (label) existing.label = label;
        this.store.items.unshift(existing);
        this.trimToLimit(opts.maxEntries);
        await this.commit();
        return true;
      }
    }

    this.store.items.unshift({
      id: createHistoryId(),
      content,
      format,
      source,
      label,
      pinned: false,
      createdAt: now,
    });

    this.trimToLimit(opts.maxEntries);
    await this.commit();
    return true;
  }

  private trimToLimit(maxEntries: number): void {
    const limit = Math.max(10, Math.min(500, Math.floor(maxEntries || 50)));
    if (this.store.items.length <= limit) return;

    const pinned = this.store.items.filter((item) => item.pinned);
    const unpinned = this.store.items.filter((item) => !item.pinned);
    const allowedUnpinned = Math.max(0, limit - pinned.length);
    const keptIds = new Set([
      ...pinned.map((item) => item.id),
      ...unpinned.slice(0, allowedUnpinned).map((item) => item.id),
    ]);
    this.store.items = this.store.items.filter((item) => keptIds.has(item.id));
  }

  async togglePin(id: string): Promise<boolean> {
    const item = this.store.items.find((entry) => entry.id === id);
    if (!item) return false;
    item.pinned = !item.pinned;
    await this.commit();
    return item.pinned;
  }

  async delete(id: string): Promise<boolean> {
    const prev = this.store.items.length;
    this.store.items = this.store.items.filter((entry) => entry.id !== id);
    if (this.store.items.length === prev) return false;
    await this.commit();
    return true;
  }

  async clear(keepPinned = true): Promise<void> {
    if (keepPinned) {
      this.store.items = this.store.items.filter((entry) => entry.pinned);
    } else {
      this.store.items = [];
    }
    await this.commit();
  }

  exportToJson(): string {
    return JSON.stringify(this.store, null, 2);
  }
}
