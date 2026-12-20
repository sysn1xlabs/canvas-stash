import type { ExtractedNodeContent } from "../clipboard/clipboard-types";
import type { CanvasNodeLike, JsonCanvasNodeData } from "../types";

function readNodeData(node: CanvasNodeLike): Partial<JsonCanvasNodeData> {
  if (typeof node.getData === "function") {
    try {
      const data = node.getData();
      if (data && typeof data === "object") {
        return data;
      }
    } catch {
      // Fall back to direct runtime properties below.
    }
  }
  if (node.unknownData && typeof node.unknownData === "object") {
    return node.unknownData;
  }
  return {};
}

/**
 * Extracts JSON Canvas v1.0 content from a Canvas node strictly read-only.
 * Never mutates the node or underlying .canvas file.
 */
export function extractNodeContent(
  node: CanvasNodeLike,
  canvasBasename?: string
): ExtractedNodeContent {
  const data = readNodeData(node);
  const id = typeof data.id === "string" ? data.id : node.id ?? "";
  const rawType = typeof data.type === "string" ? data.type : "unknown";

  if (rawType === "text" || (rawType === "unknown" && typeof node.text === "string")) {
    const text =
      typeof data.text === "string"
        ? data.text
        : typeof node.text === "string"
          ? node.text
          : "";
    return { id, type: "text", rawText: text, canvasBasename };
  }

  if (rawType === "file" || (rawType === "unknown" && typeof node.filePath === "string")) {
    const filePath =
      typeof data.file === "string"
        ? data.file
        : typeof node.filePath === "string"
          ? node.filePath
          : undefined;
    const subpath =
      typeof data.subpath === "string"
        ? data.subpath
        : typeof node.subpath === "string"
          ? node.subpath
          : undefined;
    return {
      id,
      type: "file",
      rawText: filePath ?? "",
      filePath,
      subpath,
      canvasBasename,
    };
  }

  if (rawType === "link" || (rawType === "unknown" && typeof node.url === "string")) {
    const url =
      typeof data.url === "string"
        ? data.url
        : typeof node.url === "string"
          ? node.url
          : undefined;
    return {
      id,
      type: "link",
      rawText: url ?? "",
      url,
      canvasBasename,
    };
  }

  if (rawType === "group" || (rawType === "unknown" && typeof node.label === "string")) {
    const label =
      typeof data.label === "string"
        ? data.label
        : typeof node.label === "string"
          ? node.label
          : undefined;
    return {
      id,
      type: "group",
      rawText: label ?? "",
      label,
      canvasBasename,
    };
  }

  return {
    id,
    type: "unknown",
    rawText: typeof node.text === "string" ? node.text : "",
    canvasBasename,
  };
}
