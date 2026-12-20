# Installation Guide — CanvasStash

## Option 1: Build from Source (Recommended for v0.1.0)

Prerequisites: Node.js 18+ and npm.

```bash
git clone https://github.com/sysn1xlabs/canvas-stash.git
cd canvas-stash
npm install
npm run build
```

This produces `main.js` in the repository root.

## Install into an Obsidian Vault

1. Create the plugin folder inside your vault:
   ```text
   <your-vault>/.obsidian/plugins/canvas-stash/
   ```
2. Copy these three files into that folder:
   - `main.js`
   - `manifest.json`
   - `styles.css`
3. Reload Obsidian.
4. Go to **Settings → Community plugins** and enable **CanvasStash**.

## Development Watch Mode

```bash
npm run dev
```

Rebuilds `main.js` automatically whenever files in `src/` change.
