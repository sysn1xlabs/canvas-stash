# CanvasStash

An independent, local-first productivity and clipboard toolkit for **Obsidian Canvas**, built by **sysn1xlabs**.

CanvasStash helps you copy Canvas cards in one click, manage reusable snippets and opt-in clipboard history, transform text and JSON, reuse templates, and design SVG connector routes—without modifying your `.canvas` files.

> **Version:** `1.0.0` (Stable Release) • **License:** MIT (Free) • **Platform:** Desktop & Mobile (`isDesktopOnly: false`)

## Features

- **Quick Copy:** Right-click single cards or multi-card selections to copy as Markdown, plain text, title, body, URL, or wikilink—even in read-only Canvas mode.
- **Smart Snippets:** Save cards or selections into a searchable sidebar with categories, tags, pinning, and JSON import/export.
- **Clipboard Manager:** Opt-in history sidebar recording *only* CanvasStash copies (never monitors your OS clipboard), with pinning, deduplication, configurable limits, and sensitive-content exclusion.
- **Formatting Toolkit:** Transform and preview JSON, text, and formatting presets before copying.
- **Template System:** Built-in and custom templates with categories and search.
- **Canvas Connector+:** Pure SVG connector routing engine (`straight`, `curved`, `orthogonal`, `rounded-orthogonal`, `custom`) with draggable waypoints, optional `10px` grid snapping, anchor visibility modes, and safe route persistence in `data.json`.
- **Optional Advanced Canvas Support:** Works completely standalone; adds node embed wikilink copying if Advanced Canvas is installed.

See [FEATURES.md](./FEATURES.md) and [USER_GUIDE.md](./USER_GUIDE.md) for full details.

## Privacy & Disclosures

- **Payments:** Free (MIT License).
- **Network use:** None.
- **Telemetry:** None.
- **OS Clipboard:** Writes only on explicit user actions; never reads or monitors the OS clipboard in the background.
- **Vault files:** Never modifies `.canvas` files. All settings, snippets, history, templates, and connector routes stay inside `.obsidian/plugins/canvas-stash/data.json`.

See [PRIVACY.md](./PRIVACY.md) for full details.

## Installation & Build

See [USER_GUIDE.md](./USER_GUIDE.md) or [INSTALLATION.md](./INSTALLATION.md) for release asset installation, building `main.js` from source, and migrating from pre-1.0 `canvas-toolkit`.

## Documentation

- [FEATURES.md](./FEATURES.md) — Complete v1.0.0 feature overview
- [USER_GUIDE.md](./USER_GUIDE.md) — Setup, workflows, and command reference
- [PRIVACY.md](./PRIVACY.md) — Local-first data & privacy policy
- [SUBMISSION_CHECKLIST.md](./SUBMISSION_CHECKLIST.md) — Obsidian Community Directory checklist
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Module layout & data flow
- [CHANGELOG.md](./CHANGELOG.md) — Release history
- [PROJECT_STATUS.md](./PROJECT_STATUS.md) — Build & verification status
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Contribution guidelines

## License

MIT License — Copyright (c) 2026 sysn1xlabs.
