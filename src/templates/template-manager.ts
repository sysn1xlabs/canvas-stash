import {
  TEMPLATE_SCHEMA_VERSION,
  type TemplateInput,
  type TemplateRecord,
  type TemplateStoreData,
} from "./template-types";

export const BUILT_IN_TEMPLATES: TemplateRecord[] = [
  {
    id: "builtin-canvas-card",
    name: "Research Card",
    category: "Research",
    description: "Structured Canvas card with date, source, and key notes.",
    content: "## {{title}}\n*Date: {{date}} {{time}}*\n\n### Key Notes\n- {{selection}}\n\n### Source\n{{clipboard}}",
    builtIn: true,
    createdAt: "2026-12-20T00:00:00.000Z",
    updatedAt: "2026-12-20T00:00:00.000Z",
  },
  {
    id: "builtin-ai-prompt",
    name: "AI Prompt",
    category: "Prompts",
    description: "Structured prompt template with context and output constraints.",
    content: "# Goal\n{{selection}}\n\n# Context\n{{clipboard}}\n\n# Output Requirements\n- Concise and structured\n- Highlight assumptions",
    builtIn: true,
    createdAt: "2026-12-20T00:00:00.000Z",
    updatedAt: "2026-12-20T00:00:00.000Z",
  },
  {
    id: "builtin-email",
    name: "Email Draft",
    category: "Email",
    description: "Quick email draft starter.",
    content: "Subject: {{title}}\n\nHi,\n\n{{selection}}\n\nBest regards,",
    builtIn: true,
    createdAt: "2026-12-20T00:00:00.000Z",
    updatedAt: "2026-12-20T00:00:00.000Z",
  },
  {
    id: "builtin-checklist",
    name: "Action Checklist",
    category: "Checklists",
    description: "Timestamped checklist card.",
    content: "## {{title}} — {{date}}\n- [ ] {{selection}}\n- [ ] \n- [ ] ",
    builtIn: true,
    createdAt: "2026-12-20T00:00:00.000Z",
    updatedAt: "2026-12-20T00:00:00.000Z",
  },
];

function createTemplateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `tpl_${crypto.randomUUID()}`;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `tpl_${Date.now().toString(36)}_${rand}`;
}

export function normalizeTemplateStore(raw: unknown): TemplateStoreData {
  if (!raw || typeof raw !== "object") {
    return { schemaVersion: TEMPLATE_SCHEMA_VERSION, templates: [] };
  }
  const obj = raw as Record<string, unknown>;
  const list = Array.isArray(obj.templates) ? obj.templates : [];
  const templates: TemplateRecord[] = [];
  const seenIds = new Set<string>();
  const now = new Date().toISOString();

  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const name = typeof rec.name === "string" ? rec.name.trim() : "";
    const content = typeof rec.content === "string" ? rec.content : "";
    if (!name && !content.trim()) continue;

    let id =
      typeof rec.id === "string" && rec.id.trim() ? rec.id.trim() : createTemplateId();
    if (seenIds.has(id)) id = createTemplateId();
    seenIds.add(id);

    templates.push({
      id,
      name: name || "Untitled template",
      category:
        typeof rec.category === "string" && rec.category.trim()
          ? rec.category.trim()
          : "General",
      content,
      description:
        typeof rec.description === "string" && rec.description.trim()
          ? rec.description.trim()
          : undefined,
      builtIn: false,
      createdAt: typeof rec.createdAt === "string" && rec.createdAt ? rec.createdAt : now,
      updatedAt: typeof rec.updatedAt === "string" && rec.updatedAt ? rec.updatedAt : now,
    });
  }

  return { schemaVersion: TEMPLATE_SCHEMA_VERSION, templates };
}

export class TemplateManager {
  private store: TemplateStoreData;
  private readonly persist: () => Promise<void>;
  private readonly listeners = new Set<() => void>();

  constructor(initialData: unknown, persist: () => Promise<void>) {
    this.store = normalizeTemplateStore(initialData);
    this.persist = persist;
  }

  onChange(listener: () => void): () => void {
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

  getData(): TemplateStoreData {
    return this.store;
  }

  getAll(): TemplateRecord[] {
    return [...this.store.templates, ...BUILT_IN_TEMPLATES];
  }

  getCategories(): string[] {
    const set = new Set<string>(["General"]);
    for (const tpl of this.getAll()) {
      if (tpl.category) set.add(tpl.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }

  search(term = "", category = "all"): TemplateRecord[] {
    const q = term.trim().toLowerCase();
    return this.getAll().filter((tpl) => {
      if (category !== "all" && tpl.category !== category) return false;
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.content.toLowerCase().includes(q) ||
        (tpl.description ?? "").toLowerCase().includes(q)
      );
    });
  }

  async create(input: TemplateInput): Promise<TemplateRecord> {
    const now = new Date().toISOString();
    const record: TemplateRecord = {
      id: createTemplateId(),
      name: input.name.trim() || "Untitled template",
      category: input.category?.trim() || "General",
      content: input.content,
      description: input.description?.trim() || undefined,
      builtIn: false,
      createdAt: now,
      updatedAt: now,
    };
    this.store.templates.unshift(record);
    await this.commit();
    return record;
  }

  async update(id: string, patch: Partial<TemplateInput>): Promise<TemplateRecord | null> {
    const existing = this.store.templates.find((t) => t.id === id);
    if (!existing) return null;
    if (typeof patch.name === "string") {
      existing.name = patch.name.trim() || existing.name;
    }
    if (typeof patch.category === "string") {
      existing.category = patch.category.trim() || "General";
    }
    if (typeof patch.content === "string") {
      existing.content = patch.content;
    }
    if (patch.description !== undefined) {
      existing.description = patch.description.trim() || undefined;
    }
    existing.updatedAt = new Date().toISOString();
    await this.commit();
    return existing;
  }

  async duplicate(id: string): Promise<TemplateRecord | null> {
    const existing = this.getAll().find((t) => t.id === id);
    if (!existing) return null;
    return this.create({
      name: `${existing.name} (copy)`,
      category: existing.category,
      content: existing.content,
      description: existing.description,
    });
  }

  async delete(id: string): Promise<boolean> {
    const prev = this.store.templates.length;
    this.store.templates = this.store.templates.filter((t) => t.id !== id);
    if (this.store.templates.length === prev) return false;
    await this.commit();
    return true;
  }
}
