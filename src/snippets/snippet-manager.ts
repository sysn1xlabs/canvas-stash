import {
  createSnippetId,
  deriveSnippetName,
  normalizeSnippetStore,
  normalizeTags,
  parseSnippetImport,
  serializeSnippetExport,
} from "./snippet-storage";
import type {
  Snippet,
  SnippetImportResult,
  SnippetInput,
  SnippetQuery,
  SnippetStoreData,
} from "./snippet-types";

export type SnippetChangeListener = () => void;

export class SnippetManager {
  private store: SnippetStoreData;
  private readonly persist: (data: SnippetStoreData) => Promise<void>;
  private readonly listeners = new Set<SnippetChangeListener>();

  constructor(
    initialData: unknown,
    persist: (data: SnippetStoreData) => Promise<void>
  ) {
    this.store = normalizeSnippetStore(initialData);
    this.persist = persist;
  }

  onChange(listener: SnippetChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private async commit(): Promise<void> {
    await this.persist(this.store);
    for (const listener of this.listeners) {
      listener();
    }
  }

  getData(): SnippetStoreData {
    return this.store;
  }

  getAll(): Snippet[] {
    return [...this.store.snippets];
  }

  getById(id: string): Snippet | undefined {
    return this.store.snippets.find((snippet) => snippet.id === id);
  }

  getCategories(): string[] {
    const set = new Set<string>(["General"]);
    for (const snippet of this.store.snippets) {
      if (snippet.category) {
        set.add(snippet.category);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }

  getTags(): string[] {
    const set = new Set<string>();
    for (const snippet of this.store.snippets) {
      for (const tag of snippet.tags) {
        set.add(tag);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }

  search(query: SnippetQuery = {}): Snippet[] {
    const term = (query.search ?? "").trim().toLowerCase();
    const category =
      query.category && query.category !== "all" ? query.category : undefined;
    const sort = query.sort ?? "updated";

    const filtered = this.store.snippets.filter((snippet) => {
      if (query.favoritesOnly && !snippet.favorite) return false;
      if (query.pinnedOnly && !snippet.pinned) return false;
      if (category && snippet.category !== category) return false;
      if (!term) return true;

      return (
        snippet.name.toLowerCase().includes(term) ||
        snippet.content.toLowerCase().includes(term) ||
        snippet.category.toLowerCase().includes(term) ||
        (snippet.description ?? "").toLowerCase().includes(term) ||
        snippet.tags.some((tag) => tag.includes(term))
      );
    });

    return filtered.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;

      if (sort === "name") {
        return a.name.localeCompare(b.name);
      }
      if (sort === "created") {
        return b.createdAt.localeCompare(a.createdAt);
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }

  async create(input: SnippetInput): Promise<Snippet> {
    const now = new Date().toISOString();
    const snippet: Snippet = {
      id: createSnippetId(),
      name: input.name.trim() || deriveSnippetName(input.content),
      content: input.content,
      format: input.format ?? "markdown",
      category: input.category?.trim() || "General",
      tags: normalizeTags(input.tags ?? []),
      favorite: input.favorite ?? false,
      pinned: input.pinned ?? false,
      description: input.description?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };

    this.store.snippets.unshift(snippet);
    await this.commit();
    return snippet;
  }

  async update(id: string, patch: Partial<SnippetInput>): Promise<Snippet | null> {
    const existing = this.getById(id);
    if (!existing) return null;

    if (typeof patch.name === "string") {
      existing.name = patch.name.trim() || deriveSnippetName(patch.content ?? existing.content);
    }
    if (typeof patch.content === "string") {
      existing.content = patch.content;
    }
    if (patch.format) {
      existing.format = patch.format;
    }
    if (typeof patch.category === "string") {
      existing.category = patch.category.trim() || "General";
    }
    if (patch.tags !== undefined) {
      existing.tags = normalizeTags(patch.tags);
    }
    if (typeof patch.favorite === "boolean") {
      existing.favorite = patch.favorite;
    }
    if (typeof patch.pinned === "boolean") {
      existing.pinned = patch.pinned;
    }
    if (patch.description !== undefined) {
      existing.description = patch.description.trim() || undefined;
    }
    existing.updatedAt = new Date().toISOString();

    await this.commit();
    return existing;
  }

  async delete(id: string): Promise<boolean> {
    const prevLength = this.store.snippets.length;
    this.store.snippets = this.store.snippets.filter((snippet) => snippet.id !== id);
    if (this.store.snippets.length === prevLength) {
      return false;
    }
    await this.commit();
    return true;
  }

  async duplicate(id: string): Promise<Snippet | null> {
    const existing = this.getById(id);
    if (!existing) return null;

    return this.create({
      name: `${existing.name} (copy)`,
      content: existing.content,
      format: existing.format,
      category: existing.category,
      tags: [...existing.tags],
      favorite: existing.favorite,
      pinned: false,
      description: existing.description,
    });
  }

  async toggleFavorite(id: string): Promise<boolean> {
    const existing = this.getById(id);
    if (!existing) return false;
    existing.favorite = !existing.favorite;
    existing.updatedAt = new Date().toISOString();
    await this.commit();
    return existing.favorite;
  }

  async togglePin(id: string): Promise<boolean> {
    const existing = this.getById(id);
    if (!existing) return false;
    existing.pinned = !existing.pinned;
    existing.updatedAt = new Date().toISOString();
    await this.commit();
    return existing.pinned;
  }

  exportToJson(): string {
    return serializeSnippetExport(this.store.snippets);
  }

  async importFromJson(jsonText: string): Promise<SnippetImportResult> {
    const parsed = parseSnippetImport(jsonText);
    if (parsed.error) {
      return { added: 0, skipped: parsed.skipped, errors: [parsed.error] };
    }
    if (parsed.snippets.length > 0) {
      this.store.snippets.unshift(...parsed.snippets);
      await this.commit();
    }
    return {
      added: parsed.snippets.length,
      skipped: parsed.skipped,
      errors: [],
    };
  }
}
