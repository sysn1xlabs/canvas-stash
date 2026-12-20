# Privacy Policy — CanvasStash

**Organisation:** sysn1xlabs  
**Version:** `1.0.0`  
**Last updated:** December 20, 2026

CanvasStash is local-first and private by default.

## Data Stored Locally

CanvasStash stores all plugin state inside your Obsidian vault at:

```text
<your-vault>/.obsidian/plugins/canvas-stash/data.json
```

This file holds only data you configure or create inside CanvasStash:
- **Plugin settings:** `defaultCopyFormat`, `showContextMenu`, `showNotices`, `multiCardSeparator`, `historyEnabled`, `maxHistoryEntries`, `ignoreDuplicateHistory`, `excludeSensitiveContent`, `enableAdvancedCanvasIntegration`, `defaultRoutingStyle`, `defaultAnchorVisibility`, `connectorSnapToGrid`
- **Smart Snippets:** snippets you explicitly save or import
- **Opt-in Clipboard History:** items copied through CanvasStash actions (only when `historyEnabled` is `true`, capped at `maxHistoryEntries`, with optional sensitive-content exclusion)
- **Templates:** custom templates you save
- **Canvas Connector+ routes:** edge routing definitions and waypoints saved via **Canvas Connector+**

## What CanvasStash Does NOT Do

- Never polls, reads, or monitors your OS clipboard in the background.
- Never sends analytics, telemetry, crash reports, or usage metrics.
- Never makes external network requests or requires an account/login.
- Never modifies `.canvas` files when copying content or saving connector routes.
- Never transmits your notes, snippets, templates, or clipboard history outside your vault.

## Exporting & Removing Data

- You can export snippets from the **Smart Snippets** sidebar and clear clipboard history from the **Clipboard Manager** sidebar.
- To remove all plugin data, disable and uninstall **CanvasStash** in Obsidian settings, or delete `.obsidian/plugins/canvas-stash/` from your vault.
