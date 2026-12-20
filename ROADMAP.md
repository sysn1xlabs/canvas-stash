# Roadmap — CanvasStash

**Organisation:** sysn1xlabs

- **Phase 0 — Research & Architecture** *(Completed)*
  - Ecosystem research, competitor analysis, JSON Canvas v1.0 review, Obsidian 2026 Community Directory & licensing review, PRD, Technical Decisions, Architecture.
- **Phase 1 — MVP: Quick Copy (`v0.1.0`)** *(Verified in Obsidian Vault)*
  - Canvas detection, read-only extraction for text/file/link/group nodes, copy as Markdown, plain text, title only, body only, URL, wikilink, multi-card copy, context menu integration, command palette commands, settings tab, clipboard fallback, notices.
- **Phase 2 — Smart Snippets (`v0.2.0`)** *(Verified in Obsidian Vault)*
  - Save card or selection as snippet, versioned local storage, CRUD, duplicate, favourite, pin, categories, tags, search, one-click copy, import/export, Canvas insert with fallback.
- **Phase 3 — Clipboard Manager (`v0.3.0`)** *(Source Implemented)*
  - Dedicated tabbed sidebar view, opt-in history (CanvasStash copies only), pinning, configurable limits & deduplication, privacy exclusions, JSON export.
- **Phase 4 — Formatting Toolkit (`v0.4.0`)** *(Source Implemented)*
  - Markdown formatting helpers, whitespace/blank-line cleanup, case transforms, list↔CSV conversion, JSON format & validate, 9 built-in + custom presets, live preview before copying.
- **Phase 5 — Template System (`v0.5.0`)** *(Source Implemented)*
  - Reusable card/prompt/email templates, safe variable expansion (`{{date}}`, `{{time}}`, `{{title}}`, `{{clipboard}}`, `{{selection}}`), categories, search, insert into Canvas.
- **Phase 6 — Advanced Canvas Integration (`v0.6.0`)** *(Next)*
  - Optional runtime-detected integration; test matrix with Advanced Canvas enabled, disabled, and absent.
- **Phase 7 — Pro Architecture (`v0.8.0`)**
  - Modular entitlement boundaries aligned with Obsidian's May 2026 Community Directory `Optional payments` rules; commercial validation before launch.
- **Phase 8 — Stable Release (`v1.0.0`)**
  - Full automated & manual Obsidian Desktop/Mobile vault test pass, real screenshots, troubleshooting guide, GitHub Release, and Community Directory submission.

## Post-`v1.0.0` Backlog

- **Canvas Connector+ (`FF-001`)** — Custom anchor points/waypoints, visible/invisible anchor modes, straight/curved/orthogonal/rounded-orthogonal/custom routing styles, obstacle avoidance, and companion metadata storage. See [FUTURE_FEATURES.md](./FUTURE_FEATURES.md). *(Do not implement before core toolkit stability; requires technical feasibility investigation.)*
