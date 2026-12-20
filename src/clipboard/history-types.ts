import type { CopyFormat } from "./clipboard-types";

export type HistorySource = "canvas" | "snippet" | "manual";

export interface ClipboardHistoryItem {
  id: string;
  content: string;
  format: CopyFormat | "snippet" | "text";
  source: HistorySource;
  label?: string;
  pinned: boolean;
  createdAt: string;
}

export interface ClipboardHistoryStore {
  schemaVersion: number;
  items: ClipboardHistoryItem[];
}

export interface ClipboardHistoryOptions {
  enabled: boolean;
  maxEntries: number;
  ignoreDuplicates: boolean;
  excludeSensitive: boolean;
}

export const HISTORY_SCHEMA_VERSION = 1;
