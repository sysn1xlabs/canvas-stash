import {
  CONNECTOR_SCHEMA_VERSION,
  makeRouteKey,
  type AnchorVisibility,
  type ConnectorStoreData,
  type EdgeRouteConfig,
  type RoutingStyle,
} from "./connector-types";

const VALID_STYLES: RoutingStyle[] = [
  "straight",
  "curved",
  "orthogonal",
  "rounded-orthogonal",
  "custom",
];

export function createEmptyConnectorStore(): ConnectorStoreData {
  return {
    schemaVersion: CONNECTOR_SCHEMA_VERSION,
    routes: {},
  };
}

export function normalizeConnectorStore(raw: unknown): ConnectorStoreData {
  if (!raw || typeof raw !== "object") {
    return createEmptyConnectorStore();
  }
  const obj = raw as Record<string, unknown>;
  const rawRoutes = obj.routes;
  const routes: Record<string, EdgeRouteConfig> = {};

  if (rawRoutes && typeof rawRoutes === "object" && !Array.isArray(rawRoutes)) {
    for (const [key, value] of Object.entries(rawRoutes as Record<string, unknown>)) {
      if (!value || typeof value !== "object") continue;
      const r = value as Record<string, unknown>;
      const canvasPath = typeof r.canvasPath === "string" ? r.canvasPath : "";
      const edgeId = typeof r.edgeId === "string" ? r.edgeId : "";
      if (!canvasPath || !edgeId) continue;

      const style: RoutingStyle =
        typeof r.style === "string" && VALID_STYLES.includes(r.style as RoutingStyle)
          ? (r.style as RoutingStyle)
          : "orthogonal";

      const anchorVisibility: AnchorVisibility =
        r.anchorVisibility === "hidden" ? "hidden" : "visible";

      const waypoints = Array.isArray(r.waypoints)
        ? r.waypoints
            .filter(
              (wp): wp is { x: number; y: number } =>
                Boolean(wp) &&
                typeof wp === "object" &&
                typeof (wp as Record<string, unknown>).x === "number" &&
                typeof (wp as Record<string, unknown>).y === "number"
            )
            .map((wp) => ({ x: wp.x, y: wp.y }))
        : [];

      routes[key] = {
        canvasPath,
        edgeId,
        style,
        waypoints,
        cornerRadius: typeof r.cornerRadius === "number" ? Math.max(0, Math.min(40, r.cornerRadius)) : 12,
        lineWidth: typeof r.lineWidth === "number" ? Math.max(1, Math.min(10, r.lineWidth)) : 2,
        color: typeof r.color === "string" && r.color.trim() ? r.color.trim() : "#7c7cff",
        anchorVisibility,
        snapToGrid: typeof r.snapToGrid === "boolean" ? r.snapToGrid : true,
        updatedAt: typeof r.updatedAt === "string" ? r.updatedAt : new Date().toISOString(),
      };
    }
  }

  return { schemaVersion: CONNECTOR_SCHEMA_VERSION, routes };
}

export class ConnectorRouteManager {
  private store: ConnectorStoreData;
  private readonly persist: () => Promise<void>;

  constructor(initialData: unknown, persist: () => Promise<void>) {
    this.store = normalizeConnectorStore(initialData);
    this.persist = persist;
  }

  getData(): ConnectorStoreData {
    return this.store;
  }

  getRoute(canvasPath: string, edgeId: string): EdgeRouteConfig | undefined {
    return this.store.routes[makeRouteKey(canvasPath, edgeId)];
  }

  getAllForCanvas(canvasPath: string): EdgeRouteConfig[] {
    return Object.values(this.store.routes).filter((r) => r.canvasPath === canvasPath);
  }

  getAll(): EdgeRouteConfig[] {
    return Object.values(this.store.routes);
  }

  async saveRoute(config: EdgeRouteConfig): Promise<void> {
    const key = makeRouteKey(config.canvasPath, config.edgeId);
    this.store.routes[key] = {
      ...config,
      waypoints: config.waypoints.map((wp) => ({ x: wp.x, y: wp.y })),
      updatedAt: new Date().toISOString(),
    };
    await this.persist();
  }

  async deleteRoute(canvasPath: string, edgeId: string): Promise<boolean> {
    const key = makeRouteKey(canvasPath, edgeId);
    if (!this.store.routes[key]) return false;
    delete this.store.routes[key];
    await this.persist();
    return true;
  }

  async clearAll(): Promise<void> {
    this.store.routes = {};
    await this.persist();
  }

  exportToJson(): string {
    return JSON.stringify(this.store, null, 2);
  }
}
