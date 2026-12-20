# User Guide — CanvasStash v1.0.0

## Installation

### From Release Assets
1. Download `main.js`, `manifest.json`, and `styles.css` from the latest `sysn1xlabs/canvas-stash` GitHub release.
2. Place them inside `<your-vault>/.obsidian/plugins/canvas-stash/`.
3. Restart Obsidian (or reload plugins), then open **Settings → Community plugins** and enable **CanvasStash**.

### Building From Source
```bash
git clone https://github.com/sysn1xlabs/canvas-stash.git
cd canvas-stash
npm install
npm run build
```
Copy `main.js`, `manifest.json`, and `styles.css` into `<your-vault>/.obsidian/plugins/canvas-stash/`.

### Migrating From `canvas-toolkit` (`v0.9.0` or earlier)
Because the plugin ID changed to avoid conflicting with an existing community plugin, copy your saved data from:
```text
.obsidian/plugins/canvas-toolkit/data.json
```
to:
```text
.obsidian/plugins/canvas-stash/data.json
```
Then re-enable **CanvasStash**, re-open any docked sidebar panels, and re-bind custom hotkeys.

---

## Everyday Workflows

### Quick Copy
- Right-click any Canvas card (or multi-card selection) and choose:
  - **Copy as Markdown**
  - **Copy as plain text**
  - **Copy title** / **Copy body** / **Copy URL** / **Copy wikilink**
- Works on desktop and mobile, including read-only Canvas views.

### Smart Snippets
- Right-click a card or run **Save selected card as snippet** / **Save selected text as snippet**.
- Run **Open Smart Snippets** to browse, search, filter by category/tag, pin favorites, or import/export JSON backups.

### Clipboard Manager
- Run **Open Clipboard Manager** to view recent CanvasStash copies alongside quick snippets.
- Bind a hotkey to **Copy previous clipboard item** for rapid re-use.
- Toggle history recording, max entries (`10`–`500`), deduplication, and sensitive-content filtering under **Settings → CanvasStash**.

### Formatting Toolkit
- Run **Open Formatting Toolkit**, **Format and copy selected card**, or **Format selected text**.
- Preview JSON formatting, text transforms, or preset outputs before copying.

### Templates
- Run **Open Templates** to browse built-in and custom templates.
- Run **Save selected card as template** to add a new template from an existing Canvas card.

### Canvas Connector+
- Right-click a Canvas edge and select **Configure connector route...** (or run **Open Canvas Connector+**).
- Pick a routing style (`straight`, `curved`, `orthogonal`, `rounded-orthogonal`, or `custom`), toggle visible/hidden anchors, drag waypoints with optional `10px` grid snapping, and copy the SVG path.
- Saved routes are stored in `data.json` so your `.canvas` files remain 100% standard JSON Canvas v1.0.

### Advanced Canvas (Optional)
- If Advanced Canvas is installed, **Copy node embed wikilink (Advanced Canvas)** becomes available when enabled in settings.

---

## Command Palette Reference

| Command | ID (`canvas-stash:*`) |
|---|---|
| Copy node embed wikilink (Advanced Canvas) | `copy-node-embed-wikilink` |
| Open Canvas Connector+ | `open-connector-plus` |
| Open Clipboard Manager | `open-clipboard-manager` |
| Open Smart Snippets | `open-snippets` |
| Open Templates | `open-templates` |
| Open Formatting Toolkit | `open-formatting-toolkit` |
| Format and copy selected card | `format-selected-card` |
| Format selected text | `format-selected-text` |
| Copy previous clipboard item | `copy-previous-clipboard-item` |
| Save selected card as snippet | `save-card-as-snippet` |
| Save selected card as template | `save-card-as-template` |
| Save selected text as snippet | `save-selection-as-snippet` |

---

## Troubleshooting

- **Missing context menu items:** Confirm **Settings → CanvasStash → Show context menu** is enabled.
- **Empty clipboard history:** History only records copies made through CanvasStash actions (never your OS clipboard) and requires **History enabled** to be turned on.
- **Connector route not altering native Canvas line:** Intentional—CanvasStash avoids monkey-patching Obsidian's internal renderer to stay update-safe. Use **Canvas Connector+** to design, preview, copy SVG paths, and persist routes safely.
