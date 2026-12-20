# Research — CanvasStash

**Organisation:** sysn1xlabs  
**Repository:** `sysn1xlabs/canvas-stash`  
**Phase:** Phase 0 — Research & Architecture  
**Date:** December 20, 2026

## 1. Obsidian Plugin & Canvas API

- **Official TypeScript API scope:** Obsidian Canvas exposes only partial public extension points through official TypeScript definitions (`obsidian`). In practice, community plugins interact with Canvas views and menus using workspace events such as:
  - `canvas:node-menu` — fires when right-clicking a single node.
  - `canvas:selection-menu` — fires when right-clicking a multi-node selection.
  - `canvas:edge-menu` — fires when right-clicking an edge.
- **Internal Canvas view objects:** Plugins commonly read `app.workspace.getActiveViewOfType(ItemView)` and check `view.getViewType() === "canvas"`. Properties such as `view.canvas`, `canvas.selection`, `node.getData()`, and `canvas.getData()` are runtime objects that are not formally guaranteed as stable public TypeScript contracts.
- **Implication for CanvasStash:** All runtime access to undocumented Canvas structures must be isolated inside `src/canvas/canvas-detection.ts` and `src/canvas/node-content.ts` with defensive runtime type guards. No other module may access raw internal Canvas properties directly.
- **Clipboard API:** Obsidian's submission guidelines recommend standard Web APIs (`navigator.clipboard.writeText()` and `navigator.clipboard.readText()`) instead of Node/Electron APIs whenever possible. Using Web APIs allows `isDesktopOnly: false` and keeps mobile compatibility viable. Note that image binary copying (`ClipboardItem` or Electron `clipboard.writeImage`) has platform- and OS-dependent restrictions.

## 2. JSON Canvas Specification (v1.0)

Source: https://jsoncanvas.org/spec/1.0/ (published March 11, 2024; MIT licensed)

- **Top-level keys:** `nodes` (optional array, ascending z-index) and `edges` (optional array).
- **Generic node fields:** `id` (string), `type` (`text` | `file` | `link` | `group`), `x`, `y`, `width`, `height` (integers), `color` (optional hex or preset `"1"`–`"6"`).
- **Type-specific fields:**
  - `text`: `text` (required string, Markdown syntax).
  - `file`: `file` (required vault path), `subpath` (optional, starts with `#`).
  - `link`: `url` (required string).
  - `group`: `label` (optional string), `background` (optional path), `backgroundStyle` (`cover` | `ratio` | `repeat`).
- **Edges:** `id`, `fromNode`, `toNode`, optional `fromSide`/`toSide`, `fromEnd`/`toEnd`, `color`, `label`.
- **Implication:** CanvasStash reads node data read-only for copy operations. It never writes custom metadata to `.canvas` files to support copying.

## 3. Advanced Canvas Compatibility & Licence

- **Repository:** `Developer-Mike/obsidian-advanced-canvas`
- **Licence:** **GPL-3.0**
- **Features:** Extends JSON Canvas with "Advanced JSON Canvas" metadata, graph/backlink integration, frontmatter support, node templates, flowchart shapes, custom styles (`@advanced-canvas-node-style`), enhanced readonly mode, Z-ordering, floating edges, and single-node links/embeds (`[[canvas-file-name#node-id]]`).
- **API status:** Does not expose a versioned public plugin SDK for third-party extensions; exposes styling hooks via DOM `data-*` attributes and commands.
- **Compliance decision:** Because Advanced Canvas is GPL-3.0, **no code may be copied, adapted, or derived from Advanced Canvas**. Any optional integration in Phase 6 must use runtime plugin detection (`app.plugins?.plugins?.['advanced-canvas']`) and documented command/link conventions only.

## 4. Obsidian Community Directory & Commercial Policies (2026)

Sources:
- https://docs.obsidian.md/community-directory/submission-requirements-for-plugins
- https://docs.obsidian.md/plugins/releasing/submit-plugin
- https://obsidian.md/blog/future-of-plugins/ (May 12, 2026)

Key findings affecting CanvasStash:
1. **Closed-source plugins are no longer accepted** for new submissions to the Obsidian Community directory as of May 2026. Existing closed-source plugins were temporarily grandfathered.
2. **Payment labels are mandatory** in the new Obsidian Community directory:
   - `Free`: No payment of any kind and no paid service tied to the plugin (donation/sponsorship links like GitHub Sponsors or Buy Me A Coffee are allowed via `fundingUrl`).
   - `Optional payments`: Users may optionally pay to unlock additional features or connect to a paid service/API.
   - `Paid`: Users must pay to use primary features.
3. **Directory is not a store:** Obsidian does not process payments. Plugins with paid tiers sell licences/subscriptions externally and must clearly disclose payments, network use, file system access, and clipboard access in `README.md`.
4. **Automated reviews & scorecards:** Every release is automatically scanned for security, malware, and guideline compliance (including `eslint-plugin-obsidianmd`).
5. **Manifest rules:**
   - Plugin `id` must be unique and **cannot contain `"obsidian"`** → use `canvas-stash` (not `obsidian-canvas-stash`).
   - `description` must be <= 250 characters, end with a period `.`, avoid emojis/special characters, and not start with `"This is a plugin"`.
   - Command IDs must not repeat the plugin ID (Obsidian prefixes them automatically).
   - Required GitHub release assets: `main.js`, `manifest.json`, and `styles.css` (optional).
   - Tag version must match `manifest.json` `version` (`x.y.z`).

## 5. Toolchain Baseline (from `obsidianmd/obsidian-sample-plugin`)

Current reference `devDependencies` from `obsidianmd/obsidian-sample-plugin`:
- `obsidian`: `latest`
- `typescript`: `^5.8.3`
- `esbuild`: `0.25.5`
- `eslint`: `^9.39.4`
- `eslint-plugin-obsidianmd`: `^0.4.0`
- `typescript-eslint`: `^8.59.1`
- `@types/node`: `^22.15.17`

## 6. Key Technical Risks

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Undocumented Canvas internals change in an Obsidian update | Medium | High | Isolate all Canvas DOM/runtime access in `src/canvas/canvas-detection.ts` with null-safe guards. |
| Clipboard API permissions fail in sandboxed/mobile contexts | Low–Medium | Medium | Wrap `navigator.clipboard.writeText` with fallback `document.execCommand('copy')` and explicit error `Notice`. |
| Binary image copy inconsistency across OS/mobile | High | Medium | Distinguish file path, wikilink, URL, and binary image copy clearly; do not claim universal image copy on mobile. |
| Closed-source restriction blocks Pro distribution in Community Directory | High | High | Keep core plugin open-source (MIT) in Community Directory; evaluate separate/external distribution or open-core + disclosed optional licence model in Phase 7. |
| GPL-3.0 contamination from Advanced Canvas | Low (if governed) | High | Strict clean-room implementation; zero code copied from GPL-3.0 repos. |
