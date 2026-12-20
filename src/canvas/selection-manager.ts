import type { CanvasNodeLike } from "../types";

/**
 * Normalises a single node or selection array into a deduplicated list.
 */
export function normalizeNodes(
  nodes: CanvasNodeLike | CanvasNodeLike[] | Set<CanvasNodeLike> | null | undefined
): CanvasNodeLike[] {
  if (!nodes) return [];
  if (nodes instanceof Set) return Array.from(nodes);
  if (Array.isArray(nodes)) return nodes.filter(Boolean);
  return [nodes];
}
