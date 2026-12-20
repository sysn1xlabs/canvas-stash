import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
}

test("manifest.json, package.json, and versions.json are aligned and compliant", () => {
  const manifest = readJson("manifest.json");
  const pkg = readJson("package.json");
  const versions = readJson("versions.json");

  assert.equal(manifest.id, "canvas-stash");
  assert.equal(manifest.id.toLowerCase().includes("obsidian"), false);
  assert.equal(manifest.name, "CanvasStash");
  assert.equal(manifest.version, "1.0.0");
  assert.equal(pkg.name, "canvas-stash");
  assert.equal(pkg.version, manifest.version);
  assert.equal(versions[manifest.version], manifest.minAppVersion);
  assert.equal(manifest.isDesktopOnly, false);
  assert.equal(manifest.author, "sysn1xlabs");
  assert.ok(manifest.description.length > 0 && manifest.description.length <= 250);
  assert.ok(manifest.description.endsWith("."));
});

test("required documentation, build configs, and release workflow exist", () => {
  const required = [
    "LICENSE",
    "README.md",
    "FEATURES.md",
    "USER_GUIDE.md",
    "PRIVACY.md",
    "SUBMISSION_CHECKLIST.md",
    "CHANGELOG.md",
    "esbuild.config.mjs",
    "eslint.config.mjs",
    "tsconfig.json",
    ".github/workflows/ci.yml",
    ".github/workflows/release.yml",
  ];
  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(root, rel)), `Missing ${rel}`);
  }

  const releaseYml = fs.readFileSync(path.join(root, ".github/workflows/release.yml"), "utf8");
  for (const asset of ["main.js", "manifest.json", "styles.css"]) {
    assert.ok(releaseYml.includes(asset), `release.yml missing ${asset}`);
  }
});

test("styles.css defines required CanvasStash utility and layout classes", () => {
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  for (const cls of [
    ".canvas-stash-hidden-textarea",
    ".canvas-stash-full-width",
    ".canvas-stash-waypoint-handle",
    ".canvas-stash-connector-svg",
  ]) {
    assert.ok(css.includes(cls), `Missing CSS class ${cls}`);
  }
});

test("source files contain no unsafe DOM sinks or stray pre-rebrand identifiers", () => {
  const unsafe = /\b(eval\s*\(|new\s+Function\b|\.innerHTML\b|\.outerHTML\b)/;
  const oldBrand = /(canvas[\s_-]*toolkit|CanvasToolkit|obsidian-canvas-toolkit|connector[\s_-]*studio|ConnectorStudio)/i;
  let checked = 0;

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith(".ts")) {
        checked += 1;
        const txt = fs.readFileSync(full, "utf8");
        assert.equal(unsafe.test(txt), false, `Unsafe sink in ${full}`);
        assert.equal(oldBrand.test(txt), false, `Old brand ref in ${full}`);
      }
    }
  }

  walk(path.join(root, "src"));
  assert.ok(checked >= 30, `Expected >= 30 TS files, checked ${checked}`);
});

test("settings defaults cover all plugin options and Canvas Connector+ supports 5 routing styles", () => {
  const settings = fs.readFileSync(path.join(root, "src/settings/settings.ts"), "utf8");
  for (const key of [
    "defaultCopyFormat",
    "showContextMenu",
    "showNotices",
    "multiCardSeparator",
    "historyEnabled",
    "maxHistoryEntries",
    "ignoreDuplicateHistory",
    "excludeSensitiveContent",
    "enableAdvancedCanvasIntegration",
    "defaultRoutingStyle",
    "defaultAnchorVisibility",
    "connectorSnapToGrid",
  ]) {
    assert.ok(settings.includes(key), `Missing setting key ${key}`);
  }

  for (const style of ["straight", "curved", "orthogonal", "rounded-orthogonal", "custom"]) {
    assert.ok(settings.includes(`"${style}"`), `Missing routing style ${style}`);
  }
});
