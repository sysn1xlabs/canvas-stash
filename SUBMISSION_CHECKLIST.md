# Obsidian Community Directory Submission Checklist — CanvasStash v1.0.0

Verify every item before opening a pull request against `obsidianmd/obsidian-releases`:

## Identity & Manifest
- [x] Unique plugin ID (`canvas-stash`) — does **not** conflict with `canvas-toolkit` (`freemax`) and does **not** contain `"obsidian"`.
- [x] Plugin name is `CanvasStash` (clear, distinctive, non-infringing).
- [x] `manifest.json` version is `1.0.0` and matches `package.json` and `versions.json`.
- [x] `manifest.json` description is concise (`116` chars, `<= 250`), ends with a period, and contains no emoji.
- [x] `isDesktopOnly` is `false` (uses standard Web/Obsidian APIs for Windows, macOS, and Android).
- [x] `author` is `sysn1xlabs` and `authorUrl` is `https://github.com/sysn1xlabs`.

## Repository & Release Assets
- [ ] GitHub repository renamed/created at `https://github.com/sysn1xlabs/canvas-stash` (public, MIT License).
- [ ] Local build verified with `npm ci && npm run build && npm test`.
- [ ] ESLint check passed with `npm run lint` (`eslint-plugin-obsidianmd`).
- [ ] Manual smoke test verified in Obsidian Desktop (and Android if available):
  - Quick Copy context menu (single & multi-card, read-only mode)
  - Smart Snippets sidebar (save, search, pin, import/export)
  - Clipboard Manager sidebar (opt-in history, previous item, clear)
  - Formatting Toolkit modal (JSON, text, presets)
  - Templates sidebar & save-as-template
  - Canvas Connector+ modal (5 routing styles, draggable waypoints, route persistence across reload)
- [ ] Git tag `1.0.0` pushed (no leading `v` required by Obsidian releases; workflow supports both `1.0.0` and `v1.0.0`).
- [ ] GitHub Release `1.0.0` contains `main.js`, `manifest.json`, and `styles.css` as direct release assets.

## Policy & Security Compliance
- [x] Open-source MIT license (complies with May 12, 2026 Obsidian plugin policy).
- [x] Clean-room implementation with zero GPL-3.0 code from Advanced Canvas.
- [x] Zero `eval()`, `new Function`, `innerHTML`, or `outerHTML` usage in `src/`.
- [x] Zero telemetry, zero external network requests, zero background OS clipboard polling.
- [x] Payment label ready for `community-plugins.json` submission: **Free**.
- [x] `README.md`, `PRIVACY.md`, `FEATURES.md`, `USER_GUIDE.md`, and `CHANGELOG.md` updated for `1.0.0`.
