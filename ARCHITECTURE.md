# Architecture — CanvasStash

**Organisation:** sysn1xlabs  
**Plugin ID:** `canvas-stash`

## Design Goals

- Modular separation between Canvas runtime adapters, pure formatting/content logic, clipboard I/O, and Obsidian UI.
- Pure, framework-free core functions in `src/clipboard/copy-formats.ts` and `src/canvas/node-content.ts` so they are easy to unit-test without mocking Obsidian.
- Zero empty placeholder modules — each directory is populated as its phase is implemented.

## Phase 1 (v0.1.0) Module Layout

```text
canvas-stash/
├── src/
│   ├── main.ts                      # Plugin lifecycle, event registration, command palette
│   ├── types.ts                     # Structural types for Canvas nodes & views (no undocumented deps)
│   ├── settings/
│   │   └── settings.ts              # Settings interface, defaults, load/merge helpers
│   ├── canvas/
│   │   ├── canvas-detection.ts      # Safe active Canvas view & selection retrieval
│   │   ├── node-content.ts          # Extracting raw text, URL, file path, wikilink, group label
│   │   ├── selection-manager.ts     # Normalising single vs. multi-node selections
│   │   └── node-actions.ts          # Orchestrating copy actions + feedback notices
│   ├── clipboard/
│   │   ├── clipboard-types.ts       # CopyFormat, CopyResult, CopyTarget types
│   │   ├── copy-formats.ts          # Pure formatters: Markdown, plain text, title, body, wikilink, join
│   │   └── clipboard-service.ts     # navigator.clipboard.writeText + execCommand fallback
│   └── ui/
│       └── settings-tab.ts          # Obsidian PluginSettingTab UI
├── tests/
│   └── verify-core.mjs              # Standalone Node test runner for core formatting logic
├── styles.css                       # Minimal theme-safe CSS (Obsidian variables only)
├── manifest.json                    # Plugin metadata (id: canvas-stash)
├── versions.json                    # Obsidian compatibility map
├── package.json
├── tsconfig.json
└── esbuild.config.mjs
```

## Planned Extensions (Phases 2–7)

- `src/snippets/` — Versioned local snippet storage (`loadData`/`saveData`), CRUD, categories, tags, search.
- `src/clipboard/history-manager.ts` — Opt-in bounded history buffer with deduplication & privacy filters.
- `src/formatting/` — Case conversion, whitespace/Markdown cleanup, JSON format/validate, presets.
- `src/templates/` — Safe deterministic `{{variable}}` template engine.
- `src/integrations/advanced-canvas.ts` — Isolated runtime detection and optional enhancements.
- `src/ui/clipboard-view.ts` — Dedicated Obsidian `ItemView` sidebar.

## Data Flow (Copy Action)

```text
User Trigger (Context Menu / Command Palette / Hotkey)
  -> canvas-detection.ts (safely resolves active CanvasView & nodes)
  -> selection-manager.ts (normalises target node list)
  -> node-content.ts (extracts JSON Canvas v1.0 fields read-only)
  -> copy-formats.ts (transforms to markdown | plain | title | body | url | wikilink)
  -> clipboard-service.ts (writes to clipboard with fallback)
  -> Notice (subtle feedback or actionable error)
```
