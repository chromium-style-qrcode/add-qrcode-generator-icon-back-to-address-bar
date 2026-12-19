# Copilot Instructions

Follow the canonical repository guidance in [CLAUDE.md](../CLAUDE.md) for all tasks in this repository.

Key requirement: before finishing any feature, behavior, pricing, permission, or privacy change, check and update the documentation per the Documentation Sync Rules in `CLAUDE.md`:

- `README.md` and `README-zh-CN.md` (keep both in sync)
- `CHROMEWEBSTORE.md` when the change affects the Chrome Web Store listing, screenshots/assets, permissions/CSP, privacy/data use, version history, or review notes
- `landing/privacy.html`, `landing/terms.html`, `landing/pricing.html` when data handling, price, or Pro terms change
- all 7 locale files under `locales/` for UI strings
- regenerate store screenshots/promo tiles when UI changes (`pnpm build` first, then `pnpm screenshots` / `pnpm promo`)
