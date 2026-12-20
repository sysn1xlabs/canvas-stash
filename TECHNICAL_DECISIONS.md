# Technical Decisions — CanvasStash

**Organisation:** sysn1xlabs  
**Phase:** Phase 0 — Research & Architecture  
**Date:** December 20, 2026

## TD-001: Plugin ID
- **Decision:** Use `"canvas-stash"` as `manifest.json` `id`.
- **Rationale:** Obsidian's Community Directory submission rules explicitly forbid `"obsidian"` inside the plugin `id`. The GitHub repository remains `sysn1xlabs/canvas-stash`.

## TD-002: Zero Hard Dependencies
- **Decision:** Never require Advanced Canvas or any other plugin.
- **Rationale:** Maximises adoption among standard Obsidian Canvas users and eliminates upstream breaking-change risk.

## TD-003: Read-Only Canvas Access & Internal Isolation
- **Decision:** Isolate all runtime access to undocumented Canvas objects (`view.canvas`, `canvas.selection`, `node.getData()`) inside `src/canvas/canvas-detection.ts` and `src/canvas/node-content.ts`.
- **Rationale:** Official Obsidian TypeScript definitions do not expose full Canvas internals. Containing runtime type guards in two files makes future Obsidian updates straightforward to patch.

## TD-004: Web Clipboard API Over Electron API
- **Decision:** Use `navigator.clipboard.writeText()` as the primary clipboard writer with a textarea `document.execCommand('copy')` fallback.
- **Rationale:** Complies with Obsidian submission guidelines, avoids `isDesktopOnly: true` for core text copy functionality, and preserves mobile viability. Binary image copy (which may need Electron on desktop) is deferred to a later optional desktop-only module.

## TD-005: Licence & Commercial Distribution Strategy
- **Finding:** Two major constraints govern commercialisation:
  1. `obsidian-advanced-canvas` is **GPL-3.0**, so CanvasStash must be clean-room original code with zero copied GPL-3.0 snippets.
  2. As of **May 2026**, Obsidian's new Community Directory **does not accept new closed-source plugins** and requires accurate payment labels (`Free`, `Optional payments`, or `Paid`).
- **Decision:** Licence the Phase 1–6 core plugin under the **MIT License** so it can be freely published in the Obsidian Community Directory with full transparency and community trust.
- **Pro Architecture Recommendation (Phase 7):** Keep a clean feature-gate boundary (`FeatureFlags` / modular services) so `sysn1xlabs` can later choose between:
  - **Option A (Recommended for Community Directory):** Open-core MIT plugin labeled `Optional payments` in the directory, with optional paid companion cloud/cross-vault sync service or supporter pack disclosed transparently.
  - **Option B:** Separate Pro distribution outside the Community Directory (e.g., via manual download/installer for licence-key holders), keeping the core free edition completely useful and MIT-licensed in the directory.
- **Note:** No payment code, network checks, or fake client-side entitlement locks are included in the MVP.

## TD-006: Privacy-First Clipboard Tracking
- **Decision:** Future clipboard history (Phase 3) will only record items explicitly copied through CanvasStash actions or explicitly saved by the user. It will never poll the OS clipboard in the background.
- **Rationale:** Protects passwords, API keys, and sensitive user data while complying with Obsidian's privacy disclosure requirements.

## TD-007: No Arbitrary Code Execution in Templates
- **Decision:** Phase 5 template variable expansion (`{{date}}`, `{{time}}`, `{{title}}`, `{{clipboard}}`, `{{selection}}`) will use a deterministic string-replacement parser rather than `eval` or `new Function`.
- **Rationale:** Prevents security vulnerabilities and passes automated Community Directory security scans.
