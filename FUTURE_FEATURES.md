# Future Features Backlog — CanvasStash

**Organisation:** sysn1xlabs  
**Repository:** `sysn1xlabs/canvas-stash`

Items here are **not implemented** and are intentionally deferred until the core Clipboard & Productivity Toolkit reaches `v1.0.0`.

---

## FF-001: Canvas Connector+ (Connector Routing & Anchor System)

- **Status:** Backlog — Pending post-MVP technical feasibility investigation
- **Priority:** Post-`v1.0.0` major feature candidate
- **Do Not Implement Yet:** Explicitly deferred per product direction

### 1. Problem Statement

Obsidian Canvas automatically routes edges between connected nodes, which causes lines to pass underneath cards, prevents precise intermediate waypoints/anchors, limits visual geometry control, and makes complex diagrams harder to organise.

### 2. Proposed Functionality

- **Custom Anchor Points / Waypoints:**
  - Configurable modifier key (e.g., `Alt` or `Ctrl`, checked for OS/Obsidian shortcut conflicts) to insert anchors when creating or editing a connector.
  - Click/double-click along an existing connector to insert a waypoint, drag to reposition, right-click to configure or remove.
  - Support multiple anchors per edge.
- **Anchor Display Modes:**
  - **Visible:** Small draggable handles displayed during editing.
  - **Invisible:** Route remains controlled by anchors, with handles hidden outside edit mode.
  - Configurable default visibility in settings.
- **Connector Routing Styles:**
  - Straight (direct line)
  - Curved (smooth Bezier)
  - Orthogonal (90° horizontal/vertical segments)
  - Rounded orthogonal (90° segments with configurable corner radius)
  - Custom (manually positioned waypoints)
- **Route Editing & Policies:**
  - Add, move, remove waypoints; control start/end anchor positions and direction.
  - Optional obstacle avoidance around other Canvas nodes and grid snapping.
  - Configurable policy for preserving manual routes when connected nodes move.
- **Connection Appearance:**
  - Line thickness, colour, arrow direction, start/end anchor positions, corner radius, routing style, anchor visibility, grid snapping, and automatic obstacle avoidance.

### 3. Proposed UX Interactions (To Validate Against Native Canvas)

- `Alt`-click (or configurable modifier) on a connector to insert a waypoint.
- Drag a waypoint handle to adjust the route.
- Double-click a connector to insert an anchor (verify conflict with Obsidian edge label editing).
- Right-click an anchor/edge to configure or remove it.
- Optional routing toolbar to switch between straight, curved, and orthogonal styles.

### 4. Preliminary Feasibility Notes (To Verify Post-MVP)

- **JSON Canvas v1.0 edge schema:** Official spec defines only `id`, `fromNode`, `fromSide`, `fromEnd`, `toNode`, `toSide`, `toEnd`, `color`, and `label`. It has **no** built-in fields for waypoints, routing style, or corner radius.
- **Storage options to evaluate:**
  - Companion sidecar file (e.g. `<name>.canvas.routing.json`) or plugin `data.json` keyed by `<canvasPath>:<edgeId>` to keep `.canvas` files 100% JSON Canvas v1.0 compliant.
  - Avoid silently injecting non-standard keys into `.canvas` files without explicit user opt-in.
- **Rendering & API investigation checklist:**
  - Inspect how Obsidian renders Canvas edges (SVG paths inside Canvas DOM) and whether overriding path rendering requires fragile monkey-patching of internal methods.
  - Check whether `canvas:edge-menu` is sufficient for style/waypoint configuration without conflicting with native edge selection or label editing.
  - Verify whether Advanced Canvas (GPL-3.0) offers pathfinding/edge customization and ensure zero code reuse or hard dependency.
  - If direct custom edge rendering proves too fragile against Obsidian updates, propose the safest alternative (e.g., overlay SVG layer synced with Canvas transform, or read-only style presets via supported CSS attributes).

### 5. Compatibility Constraints

- Must remain optional and disabled cleanly if unused.
- Must work with standard Obsidian Canvas (no Advanced Canvas dependency).
- Must never break existing `.canvas` files or other Canvas plugins.
