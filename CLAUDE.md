# CLAUDE.md

Guidance for AI coding agents working in this repository. This file is the canonical source; `AGENTS.md` and `.github/copilot-instructions.md` point here so all agents follow the same rules.

## Project Overview

Chrome extension (WXT + React 19 + TypeScript) that generates Chromium-style QR codes, plus a one-time QR Pro tier ($9.99, Waffo Pancake checkout + Cloudflare Worker license server). UI is localized in 7 locales. See `README.md` / `README-zh-CN.md` for feature documentation and `CHROMEWEBSTORE.md` for Chrome Web Store listing metadata.

## Commands

- `pnpm dev` — WXT dev mode
- `pnpm build` / `pnpm zip` — production build / store zip
- `pnpm compile` — TypeScript check
- `pnpm test` — unit (Vitest) + e2e (Playwright, builds extension first)
- `pnpm format` — Prettier
- `pnpm screenshots` / `pnpm promo` — regenerate store screenshots and promo tiles (run `pnpm build` first; requires `pnpm exec playwright install chromium`)

## Documentation Sync Rules (Required)

A feature, behavior, pricing, permission, or privacy change is **not complete** until the relevant docs are checked and updated. Before finishing a task, review this checklist:

1. **`README.md` and `README-zh-CN.md` (always together, kept in sync)**
   - Update both when changing user-visible features, UI tabs, export formats, QR decoding, history limits/search, shortcuts, style customization, Pro features/gating, pricing/activation/device limits, privacy/storage behavior, supported locales, tech stack, scripts, environment variables, or project structure.
   - Keep the Free vs Pro comparison table accurate against `src/lib/pro.ts` and `src/lib/history.ts`.

2. **`CHROMEWEBSTORE.md` (store-facing changes)**
   - Update "Last Updated" date.
   - **Store Listing**: name, short/detailed description, single purpose when features change.
   - **Graphics & Assets**: regenerate assets if UI changed (`pnpm build && pnpm screenshots`, or `pnpm promo`), update filenames/status, and keep "Screenshot Notes" matching `scripts/compose-store-screenshots.mjs`.
   - **Permissions Justification**: update whenever manifest permissions, content scripts, host matches, web-accessible resources, or CSP change (`wxt.config.ts`).
   - **Privacy & Data Use**: update whenever storage (`chrome.storage.sync` / `local` / `session`), network requests, license server behavior, payment processor (Waffo Pancake), or other data flows change.
   - **Version History**: add a row for every released version with date, changes, and status. Keep aligned with `package.json`, git tags/releases, and `CHANGELOG.md`. Note that the release workflow auto-publishes tagged stable versions to the Chrome Web Store; listing text/assets are still updated manually in the dashboard.
   - **Review Notes**: keep known limitations and reviewer notes (e.g. restricted pages, content-script behavior, WASM/CSP, license device limit, checkout/activation flow) current.

3. **Web/legal docs in `landing/`**
   - Update `landing/privacy.html` when storage, data collection, sub-processors, or license server handling changes.
   - Update `landing/terms.html` and `landing/pricing.html` when price, Pro feature list, refunds, or device limits change.

4. **Locales**
   - Add or update UI strings in all 7 locale files under `locales/` (`en`, `zh_CN`, `zh_TW`, `ja`, `pt_BR`, `fr`, `hi`), not just `en`.

5. **Final check**
   - Report in the final summary which docs/assets were updated, or explicitly state why no documentation change was needed.
