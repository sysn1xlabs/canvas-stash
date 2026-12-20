# Features — CanvasStash v1.0.0

**Plugin ID:** `canvas-stash`  
**Organisation:** `sysn1xlabs`  
**License:** MIT

CanvasStash is a local-first productivity and clipboard toolkit for **Obsidian Canvas**. It works with standard JSON Canvas v1.0 files on desktop and mobile (`isDesktopOnly: false`) without modifying `.canvas` files.

## 1. Quick Copy
- One-click context menu copy on single cards and multi-card selections:
  - Copy as Markdown
  - Copy as plain text
  - Copy title
  - Copy body
  - Copy URL
  - Copy wikilink
- Works in read-only Canvas mode and supports `text`, `file`, `link`, and `group` nodes.
- Uses `navigator.clipboard.writeText()` with a safe textarea fallback.
- Configurable default copy format, multi-card separator, context menu visibility, and copy notifications.

## 2. Smart Snippets
- Save selected Canvas cards or editor text as reusable snippets.
- Dedicated **Smart Snippets** sidebar view (`canvas-stash-snippets`).
- Organize snippets with categories, tags, pinning, search, and filtering.
- Insert, copy, edit, delete, and import/export snippets as JSON.

## 3. Clipboard Manager
- Dedicated **Clipboard Manager** sidebar view (`canvas-stash-clipboard`) combining opt-in history and quick snippet access.
- Records **only** content copied through CanvasStash actions—never monitors the OS clipboard in the background.
- Configurable history limit (`10`–`500`, default `50`), duplicate suppression, pinning, search, and sensitive-content exclusion.
- **Copy previous clipboard item** command for fast keyboard workflows.

## 4. Formatting Toolkit
- Interactive **Formatting Toolkit** modal (`open-formatting-toolkit`, `format-selected-card`, `format-selected-text`).
- JSON tools (format, minify, validate, extract), text transformations, and reusable formatting presets.
- Live preview before copying the transformed output.

## 5. Template System
- Dedicated **Templates** sidebar view (`canvas-stash-templates`) and **Save selected card as template** command.
- Built-in and custom templates with categories, search, and variable rendering.
- One-click copy or preview directly from the sidebar.

## 6. Canvas Connector+
- Pure SVG connector routing engine supporting **5 routing styles**:
  - Straight
  - Curved
  - Orthogonal
  - Rounded orthogonal (default)
  - Custom (waypoint-driven)
- Interactive **Canvas Connector+** modal (`open-connector-plus` and `canvas:edge-menu` → **Configure connector route...**) with draggable waypoints, optional `10px` grid snapping, and visible/hidden anchor modes.
- Copies generated SVG path output and persists route definitions safely inside plugin `data.json`—never modifying `.canvas` files or monkey-patching Obsidian's internal Canvas renderer.

## 7. Optional Advanced Canvas Integration
- Detects whether **Advanced Canvas** is installed; CanvasStash works fully without it.
- Adds **Copy node embed wikilink (Advanced Canvas)** when enabled.
- Clean-room MIT implementation—contains zero GPL-3.0 code from Advanced Canvas.

## 8. Free & Local-First Architecture
- Feature-flag architecture (`src/entitlements/feature-flags.ts`) prepared for future modular tiers while keeping the core Community Directory release completely free and open-source (MIT).
- Zero telemetry, zero external network calls, and zero account requirements.
