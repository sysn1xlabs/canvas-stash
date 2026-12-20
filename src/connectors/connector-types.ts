export type RoutingStyle =
  | "straight"
  | "curved"
  | "orthogonal"
  | "rounded-orthogonal"
  | "custom";

export type AnchorVisibility = "visible" | "hidden";

export interface Waypoint {
  x: number;
  y: number;
}

export interface EdgeRouteConfig {
  canvasPath: string;
  edgeId: string;
  style: RoutingStyle;
  waypoints: Waypoint[];
  cornerRadius: number;
  lineWidth: number;
  color: string;
  anchorVisibility: AnchorVisibility;
  snapToGrid: boolean;
  updatedAt: string;
}

export interface ConnectorStoreData {
  schemaVersion: number;
  routes: Record<string, EdgeRouteConfig>;
}

export const CONNECTOR_SCHEMA_VERSION = 1;

export function makeRouteKey(canvasPath: string, edgeId: string): string {
  return `${canvasPath}::${edgeId}`;
}
