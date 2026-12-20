export type CopyFormat =
  | "markdown"
  | "plain"
  | "title"
  | "body"
  | "url"
  | "wikilink";

export interface CopyResult {
  ok: boolean;
  copiedText: string;
  itemCount: number;
  format: CopyFormat;
  error?: string;
}

export interface ExtractedNodeContent {
  id: string;
  type: "text" | "file" | "link" | "group" | "unknown";
  rawText: string;
  filePath?: string;
  subpath?: string;
  url?: string;
  label?: string;
  canvasBasename?: string;
}
