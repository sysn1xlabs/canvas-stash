# Changelog

All notable changes to CanvasStash (`sysn1xlabs/canvas-stash`) will be documented in this file.

## [1.0.0] - 2026-12-20

### Stable Release
- Completed Phase 8 documentation and release automation:
  - Added [FEATURES.md](./FEATURES.md), [USER_GUIDE.md](./USER_GUIDE.md), and [SUBMISSION_CHECKLIST.md](./SUBMISSION_CHECKLIST.md).
  - Updated [README.md](./README.md) and [PRIVACY.md](./PRIVACY.md) to reflect all `v1.0.0` modules and exact `data.json` fields.
  - Added GitHub Actions release workflow (`.github/workflows/release.yml`) to build and publish `main.js`, `manifest.json`, and `styles.css` on version tags.
- Finalized **CanvasStash** (`canvas-stash`) with Quick Copy, Smart Snippets, Clipboard Manager, Formatting Toolkit, Template System, **Canvas Connector+**, optional Advanced Canvas integration, and clean-room MIT licensing.

## [0.9.1] - 2026-12-20

### Changed (Project Rebrand)
- Renamed product from **Canvas Toolkit** to **CanvasStash** and updated plugin ID from `canvas-toolkit` to `canvas-stash` to avoid colliding with the existing community plugin by `freemax`.
- Renamed **Canvas Connector Studio** to **Canvas Connector+** (command ID `open-connector-plus`, modal `ConnectorPlusModal`, flag `connector_plus_pro`).
- Updated plugin class/type names (`CanvasStashPlugin`, `CanvasStashSettings`, `CanvasStashSettingTab`), view type IDs (`canvas-stash-clipboard`, `canvas-stash-snippets`, `canvas-stash-templates`), CSS class prefixes (`.canvas-stash-*`), and documentation/issue templates.
- Updated repository references to `sysn1xlabs/canvas-stash` and package name to `canvas-stash`.
- **Preserved unchanged:** all `v0.9.0` features, `data.json` persistence schema (settings, snippets, clipboard history, templates, connector routes), standard JSON Canvas v1.0 compliance, and desktop/mobile support.

### Migration Note for Early Testers
- Because the plugin ID changed, Obsidian creates `.obsidian/plugins/canvas-stash/`. Copy your existing `data.json` from `.obsidian/plugins/canvas-toolkit/data.json` to preserve settings, snippets, history, templates, and saved connector routes, and re-bind any custom hotkeys.

## [0.9.0] - 2026-12-20

### Added
- **Canvas Connector Studio (`src/connectors/`, `src/ui/connector-modal.ts`):**
  - Pure SVG routing engine supporting 5 routing styles: **Straight**, **Curved**, **Orthogonal (90°)**, **Rounded orthogonal**, and **Custom waypoints** (`routing-engine.ts`).
  - Interactive SVG preview modal: click to add waypoints, drag handles to reposition, double-click handles to remove, toggle **Visible / Hidden** anchors, adjust corner radius, line thickness, colour, and 10px grid snapping.
  - Companion route storage (`route-manager.ts`) inside plugin `data.json` keyed by `<canvasPath>::<edgeId>` so `.canvas` files stay 100% JSON Canvas v1.0 compliant.
  - Added **Configure connector route...** to `canvas:edge-menu`, **Open Canvas Connector Studio** command, and **Canvas Connector Studio** settings section.
  - **Known limitation:** Obsidian's internal Canvas SVG edge renderer is intentionally not monkey-patched to prevent breakage on Obsidian updates; Connector Studio designs, previews, copies SVG paths, and persists route definitions safely.

## [0.8.0] - 2026-12-20

### Added
- Pro Architecture Foundation (`src/entitlements/feature-flags.ts`, `COMMERCIAL_STRATEGY.md`).

## [0.6.0] - 2026-12-20

### Added
- Optional runtime-detected Advanced Canvas integration (`Copy embed wikilink`, live status indicator, settings toggle).

## [0.5.0] - 2026-12-20

### Added
- Safe Template System with deterministic variable expansion, 4 starter templates, CRUD, Templates sidebar, and Canvas insert/fallback.

## [0.4.0] - 2026-12-20

### Added
- Formatting Toolkit with safe JSON tools, text/Markdown transformations, 9 built-in + custom presets, and live preview modal.

## [0.3.0] - 2026-12-20

### Added
- Opt-in privacy-first Clipboard History Manager, tabbed Clipboard Manager sidebar, copy-previous command, and privacy settings.

## [0.2.0] - 2026-12-20

### Added
- Smart Snippets versioned storage, CRUD, favourites, pinning, categories, tags, search, sort, validated JSON import/export, sidebar view, and modals.

## [0.1.0] - 2026-12-20

### Added
- Phase 0 research & architecture docs and core Quick Copy MVP.
