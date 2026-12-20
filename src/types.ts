export type JsonCanvasNodeType = "text" | "file" | "link" | "group";

export interface JsonCanvasNodeData {
  id: string;
  type: JsonCanvasNodeType | (string & {});
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  text?: string;
  file?: string;
  subpath?: string;
  url?: string;
  label?: string;
}

export interface CanvasNodeLike {
  id?: string;
  unknownData?: Partial<JsonCanvasNodeData>;
  text?: string;
  filePath?: string;
  subpath?: string;
  url?: string;
  label?: string;
  getData?: () => Partial<JsonCanvasNodeData>;
}

export interface CanvasInstanceLike {
  selection?: Set<CanvasNodeLike>;
  readonly?: boolean;
  x?: number;
  y?: number;
  createTextNode?: (options: {
    pos: { x: number; y: number };
    size?: { width: number; height: number };
    text: string;
    save?: boolean;
    focus?: boolean;
  }) => unknown;
  requestSave?: () => void;
}

export interface CanvasViewLike {
  getViewType: () => string;
  canvas?: CanvasInstanceLike;
  file?: {
    path?: string;
    basename?: string;
  } | null;
}
