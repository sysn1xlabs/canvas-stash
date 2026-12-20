# Competitor Analysis — Obsidian Canvas Plugins

**Organisation:** sysn1xlabs  
**Phase:** Phase 0 — Research & Architecture  
**Date:** December 20, 2026

This analysis is based on inspected plugin repositories and Obsidian Community directory listings.

| Plugin | Primary Focus | What It Does | Gaps / Limitations | Licence | Integration Feasibility |
| --- | --- | --- | --- | --- | --- |
| **Advanced Canvas** (`Developer-Mike/obsidian-advanced-canvas`) | Power-user Canvas enhancements | Adds graph/backlink support, frontmatter, flowchart shapes, node templates, enhanced readonly mode, auto-resizing, and single-node links (`[[canvas#node-id]]`). | Not a clipboard manager, snippet library, or text formatter. Uses extended JSON Canvas attributes. | GPL-3.0 | Optional runtime detection only (no code reuse, no hard dependency). |
| **Canvas Node Linker** (`mvstro` / community listing) | Node wikilink copying | Adds a right-click menu item on Canvas nodes to copy a wikilink to that node. | Single narrow action only; no body/plain-text copy, no snippets, no clipboard history, no formatting. | Verify repo before any reference | None needed; CanvasStash implements independent wikilink copying. |
| **Canvas Card Info** (`jihan` / community listing) | Card metadata copying | Adds "Copy card info" context menu for text, file, link, and group cards (id, fields, x/y, w/h, color) in readable text, raw JSON, or both; supports multi-select. Desktop & Mobile. | Focused on metadata inspection/export rather than clean content copy, snippets, templates, or formatting. | MIT | None needed; complementary concept. |
| **Canvas Read-Only Copy** (`canvas-readonly-copy-fix`) | Copying in read-only mode | Targets copying text from Canvas cards when Canvas is in read-only mode. | Narrow bug-fix/utility scope; no snippet management, clipboard history, or formatting presets. | Verify repo | None needed; CanvasStash reads node data directly so copying works in read-only mode natively. |
| **Canvas Format Brush** (`wenlzhang/obsidian-canvas-format-brush`) | Visual card style painter | Copies and pastes visual attributes (card size and color) between Canvas elements via context menu and commands, with status bar indicator. | Copies *visual node styling*, not text content, Markdown formatting, or snippets. | Verify repo | Not required; completely distinct domain (visual layout vs. content productivity). |
| **Canvas Image Clipboard** (`oldking` / community listing) | Native image/file copy | Intercepts `Cmd+C` on macOS when one file/image node is selected; writes PNG/JPG/JPEG/WebP image data or file URL via Electron native clipboard while keeping Canvas clone paste. | Desktop-only (macOS tested); Electron clipboard dependency; single-node only; no text/snippet/history tools. | MIT | Optional desktop-only future enhancement pattern (Phase 6/8); must keep mobile fallback. |
| **Canvas Loom** (`woxin667/Canvas-Loom`) | Card splitting, merging & batch tools | Splits/merges cards, provides a Loom workspace sidebar (Preview, Sort, Find & Replace), numeric badges, layout spacing, and PNG card export. | Heavy layout/composition workflow; not a personal clipboard history, reusable prompt library, or formatting preset tool. | Verify repo | Complementary; no runtime integration required. |
| **Canvas Card View** (`ML9373/canvas-card-view`) | File card display toggle | Switches Markdown file cards between editable preview and compact link display. | Display toggle only; does not copy content or manage snippets/clipboard history. | Verify repo | None needed. |

## Strategic Differentiation for CanvasStash

Existing plugins solve isolated, single-purpose tasks (linking a node, inspecting metadata JSON, copying an image with Electron, painting card colors, or merging cards). **None** provides a unified, local-first Canvas productivity layer combining:
1. **One-click content copy** (plain text, Markdown, title-only, body-only, URL, wikilink, multi-card).
2. **Smart Snippet Library** (reusable prompts, emails, code, messages with categories, tags, favourites).
3. **Opt-in Clipboard History Sidebar** (only tracking items copied via CanvasStash — never snooping the OS clipboard).
4. **Text Formatting Toolkit & Presets** (Markdown cleanup, case transforms, JSON validation, custom presets).
5. **Safe Template System** (`{{date}}`, `{{time}}`, `{{title}}`, `{{clipboard}}`, `{{selection}}` with zero arbitrary JS execution).
6. **Zero mandatory dependencies** — works cleanly on standard Obsidian Canvas, desktop and mobile where supported.
