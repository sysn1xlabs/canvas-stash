import type { RoutingStyle, Waypoint } from "./connector-types";

export function snapPointToGrid(point: Waypoint, gridSize = 10): Waypoint {
  const size = Math.max(1, Math.round(gridSize));
  return {
    x: Math.round(point.x / size) * size,
    y: Math.round(point.y / size) * size,
  };
}

/**
 * Generates an SVG path string for a connector between `start` and `end`
 * using the requested routing style and optional intermediate waypoints.
 */
export function buildConnectorPath(
  start: Waypoint,
  end: Waypoint,
  style: RoutingStyle,
  waypoints: Waypoint[] = [],
  cornerRadius = 12
): string {
  if (style === "straight") {
    return `M ${start.x} ${start.y} L ${end.x} ${end.y}`;
  }

  if (style === "curved") {
    if (waypoints.length > 0) {
      return buildSmoothCurveThroughPoints([start, ...waypoints, end]);
    }
    const dx = Math.max(40, Math.abs(end.x - start.x) * 0.5);
    return `M ${start.x} ${start.y} C ${start.x + dx} ${start.y}, ${end.x - dx} ${end.y}, ${end.x} ${end.y}`;
  }

  if (style === "orthogonal" || style === "rounded-orthogonal") {
    const orthoPoints = buildOrthogonalPoints(start, end, waypoints);
    if (style === "rounded-orthogonal" && cornerRadius > 0) {
      return buildRoundedPolylinePath(orthoPoints, cornerRadius);
    }
    return buildPolylinePath(orthoPoints);
  }

  // Custom: follow user waypoints directly with subtle rounding when configured.
  const pts = [start, ...waypoints, end];
  if (cornerRadius > 0 && pts.length > 2) {
    return buildRoundedPolylinePath(pts, cornerRadius);
  }
  return buildPolylinePath(pts);
}

export function buildOrthogonalPoints(
  start: Waypoint,
  end: Waypoint,
  waypoints: Waypoint[] = []
): Waypoint[] {
  const raw = [start, ...waypoints, end];
  const result: Waypoint[] = [raw[0]];

  for (let i = 0; i < raw.length - 1; i++) {
    const a = raw[i];
    const b = raw[i + 1];
    if (a.x !== b.x && a.y !== b.y) {
      const midX = Math.round((a.x + b.x) / 2);
      result.push({ x: midX, y: a.y });
      result.push({ x: midX, y: b.y });
    }
    result.push(b);
  }

  return deduplicateAdjacent(result);
}

function buildPolylinePath(points: Waypoint[]): string {
  if (points.length === 0) return "";
  const [first, ...rest] = points;
  const segments = rest.map((p) => `L ${p.x} ${p.y}`).join(" ");
  return `M ${first.x} ${first.y} ${segments}`.trim();
}

function buildRoundedPolylinePath(points: Waypoint[], radius: number): string {
  if (points.length < 3) return buildPolylinePath(points);

  const parts: string[] = [`M ${points[0].x} ${points[0].y}`];

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;

    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);

    if (len1 === 0 || len2 === 0) {
      parts.push(`L ${curr.x} ${curr.y}`);
      continue;
    }

    const r = Math.min(radius, len1 / 2, len2 / 2);
    const p1 = {
      x: curr.x - (v1x / len1) * r,
      y: curr.y - (v1y / len1) * r,
    };
    const p2 = {
      x: curr.x + (v2x / len2) * r,
      y: curr.y + (v2y / len2) * r,
    };

    parts.push(`L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`);
    parts.push(`Q ${curr.x} ${curr.y} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`);
  }

  const last = points[points.length - 1];
  parts.push(`L ${last.x} ${last.y}`);
  return parts.join(" ");
}

function buildSmoothCurveThroughPoints(points: Waypoint[]): string {
  if (points.length < 2) return "";
  if (points.length === 2) {
    return buildConnectorPath(points[0], points[1], "curved");
  }
  const parts: string[] = [`M ${points[0].x} ${points[0].y}`];
  for (let i = 1; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    parts.push(`Q ${curr.x} ${curr.y} ${midX.toFixed(1)} ${midY.toFixed(1)}`);
  }
  const last = points[points.length - 1];
  parts.push(`L ${last.x} ${last.y}`);
  return parts.join(" ");
}

function deduplicateAdjacent(points: Waypoint[]): Waypoint[] {
  const out: Waypoint[] = [];
  for (const pt of points) {
    const prev = out[out.length - 1];
    if (!prev || prev.x !== pt.x || prev.y !== pt.y) {
      out.push(pt);
    }
  }
  return out;
}
