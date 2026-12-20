export type SnippetFormat = "markdown" | "plain" | "code" | "prompt" | "url";

export type SnippetSortOrder = "updated" | "name" | "created";

export interface Snippet {
  id: string;
  name: string;
  content: string;
  format: SnippetFormat;
  category: string;
  tags: string[];
  favorite: boolean;
  pinned: boolean;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SnippetStoreData {
  schemaVersion: number;
  snippets: Snippet[];
}

export interface SnippetInput {
  name: string;
  content: string;
  format?: SnippetFormat;
  category?: string;
  tags?: string[];
  favorite?: boolean;
  pinned?: boolean;
  description?: string;
}

export interface SnippetQuery {
  search?: string;
  category?: string;
  favoritesOnly?: boolean;
  pinnedOnly?: boolean;
  sort?: SnippetSortOrder;
}

export interface SnippetImportResult {
  added: number;
  skipped: number;
  errors: string[];
}

export const SNIPPET_SCHEMA_VERSION = 1;
