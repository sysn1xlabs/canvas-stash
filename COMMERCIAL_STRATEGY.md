# Commercial & Distribution Strategy — CanvasStash

**Organisation:** sysn1xlabs  
**Plugin ID:** `canvas-stash`  
**Phase:** Phase 7 — Pro Architecture (`v0.8.0`)  
**Status:** Design & Validation (No payments implemented)

## 1. Policy Constraints (Obsidian Community Directory, May 2026)

1. **Open-source requirement:** As of May 12, 2026, Obsidian's Community Directory **does not accept new closed-source plugins**.
2. **Mandatory payment labels:** Every listing must accurately declare one of:
   - `Free` — no payment and no paid service tied to the plugin (donations/sponsors allowed via `fundingUrl`).
   - `Optional payments` — optional paid upgrades or optional connection to a paid service/API.
   - `Paid` — payment required for primary features.
3. **External checkout only:** Obsidian's directory is not a payment processor. All payments must occur externally and be clearly disclosed in `README.md`.
4. **No GPL-3.0 contamination:** CanvasStash is clean-room MIT-licensed code; it never incorporates code from Advanced Canvas (GPL-3.0).

## 2. Recommended Free vs. Pro Boundary

### Free (Community Edition — MIT License)
Every core feature already shipped remains free and genuinely useful:
- Quick Copy (Markdown, plain text, title, body, URL, wikilink, multi-card).
- Smart Snippets (local storage, CRUD, categories, tags, favourites, pinning, JSON import/export).
- Privacy-first Clipboard Manager sidebar (opt-in local history, pinning, sensitive-pattern exclusion).
- Formatting Toolkit (Markdown/text/JSON transforms, 9 built-in + custom presets, live preview).
- Safe Template System (`{{date}}`, `{{time}}`, `{{title}}`, `{{clipboard}}`, `{{selection}}`).
- Optional Advanced Canvas integration (runtime-detected).

### Candidate Pro Edition Features (Post-`v1.0.0` Validation)
- Cross-vault snippet library sync.
- Multi-library snippet workspaces & team sharing.
- Advanced batch card export pipelines.
- **Canvas Connector+ (`FF-001`)** — pending post-MVP technical feasibility study.

## 3. Distribution Options

| Option | Community Directory Label | Pros | Trade-offs |
| --- | --- | --- | --- |
| **Option A: Open-Core + Paid Companion Service** *(Recommended)* | `Optional payments` | Stays in Community Directory, preserves user trust, passes open-source & automated review policies. | Core plugin code stays MIT; value accrues from optional hosted sync, team libraries, or supporter packs. |
| **Option B: Free Directory Plugin + Separate Pro Installer** | `Free` (core repo) | Core stays 100% open-source; Pro binary distributed separately outside the directory. | Higher friction for users installing Pro (manual download/update outside Community Directory). |

## 4. Security & Entitlement Principles

- **Never** ship weak/fake client-side-only entitlement locks inside an open-source bundle as a "security boundary".
- Enforce server-side entitlements for any paid hosted/sync services using short-lived signed tokens.
- Keep `src/entitlements/feature-flags.ts` decoupled so future paid modules can be registered cleanly without cluttering core code.

## 5. Upgrade Flow UX Principles

- Zero pop-up nags during copy/snippet/template workflows.
- Never artificially cripple standard Canvas copying or local storage.
- Surface Pro information only in a calm, optional **About / Pro** section inside plugin settings once a Pro offering actually exists.

## 6. Pre-Launch Disclosure Checklist

Before switching the Community Directory label from `Free` to `Optional payments`:
- [ ] Update `README.md` with clear **Payments**, **Network Use**, and **Privacy** disclosures.
- [ ] Publish Terms of Service, Refund Policy, and Privacy Policy for any external checkout.
- [ ] Document exact data stored locally vs. synced externally.
- [ ] Confirm mobile App Store / Google Play compliance if offering mobile paid unlocks.
