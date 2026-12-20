# Product Requirements Document (PRD) — CanvasStash

**Product Name:** CanvasStash  
**Plugin ID:** `canvas-stash`  
**Organisation:** sysn1xlabs  
**Repository:** `sysn1xlabs/canvas-stash`  
**Version Scope:** v0.1.0 (MVP) through v1.0.0

## 1. Problem Statement

Obsidian Canvas users frequently store AI prompts, notes, snippets, URLs, checklists, and draft messages inside Canvas cards. Extracting content today requires double-clicking a card, entering edit mode, selecting text manually, and pressing `Ctrl+C`/`Cmd+C`. This breaks flow, especially in read-only canvases or multi-card selections, and Obsidian Canvas offers no built-in snippet library, personal clipboard history, or text transformation presets.

## 2. Target Users

- Standard Obsidian Canvas users (core primary audience).
- AI prompt creators and researchers reusing prompts across apps.
- Developers storing code snippets, JSON payloads, and commands.
- Students, writers, and business users organising templates and messages.
- Advanced Canvas users seeking optional workflow enhancements.

## 3. Core Product Principles

1. **Independent first:** Works fully on standard Obsidian Canvas without Advanced Canvas or any other plugin.
2. **Non-destructive:** Copy operations never alter `.canvas` files or inject non-standard metadata.
3. **Local-first & private:** Zero telemetry, zero external network calls, and never silently monitors the OS clipboard.
4. **Fast & native:** One-click context menu actions, command palette commands, and Obsidian-native theming.

## 4. MVP Requirements (Phase 1 — v0.1.0)

| ID | Requirement | Acceptance Criteria |
| --- | --- | --- |
| MVP-1 | Canvas detection | Safely detects active Canvas view and handles non-Canvas views without throwing. |
| MVP-2 | Copy entire card (Markdown) | Copies raw Markdown text for text nodes, formatted reference for file/link/group nodes. |
| MVP-3 | Copy card as plain text | Strips Markdown formatting (headings, bold/italic, links, inline code, checklists, blockquotes) cleanly. |
| MVP-4 | Copy card title only | Extracts the first heading line or first non-empty line; gracefully notifies when absent. |
| MVP-5 | Copy card body only | Copies card content excluding the title line; preserves multiline structure and Unicode. |
| MVP-6 | Copy URL / Wikilink | Copies link node URLs, extracted URLs, or Obsidian wikilink `[[file]]` / `[[canvas#node-id]]`. |
| MVP-7 | Multi-card copy | Copies multiple selected cards joined with a configurable separator. |
| MVP-8 | Context menu & commands | Exposes actions on `canvas:node-menu`, `canvas:selection-menu`, and Obsidian Command Palette. |
| MVP-9 | Settings tab | Configurable default copy format, multi-card separator, context menu toggles, and copy notices. |
| MVP-10 | Clipboard fallback & errors | Uses `navigator.clipboard.writeText` with safe fallback and clear user-facing error notices. |

## 5. Subsequent Module Roadmap

- **Module B (v0.2.0):** Smart Snippet System (CRUD, favourites, categories, tags, search, one-click copy).
- **Module C (v0.3.0):** Clipboard Manager sidebar view (history, pinning, privacy exclusions, import/export).
- **Module D (v0.4.0):** Text Formatting Toolkit (cleanup, case transforms, JSON formatter/validator, presets).
- **Module E (v0.5.0):** Template System (variables `{{date}}`, `{{time}}`, `{{title}}`, `{{clipboard}}`, `{{selection}}`).
- **Module F (v0.6.0):** Optional Advanced Canvas integration (runtime-detected, isolated).
- **Module G/H (v0.8.0–1.0.0):** Unified search, verified image/file handling, optional Pro architecture, and release polish.

## 6. Non-Goals (MVP)

- No OS-wide background clipboard watching.
- No payment or licence-key verification in v0.1.0.
- No cloud sync or external APIs.
- No modifying `.canvas` JSON structure.
