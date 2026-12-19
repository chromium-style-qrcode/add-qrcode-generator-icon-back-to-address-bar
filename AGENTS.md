# AGENTS.md

The canonical project guidance for AI coding agents lives in [CLAUDE.md](./CLAUDE.md). Read and follow it for all work in this repository.

Most important rule: a feature, behavior, pricing, permission, or privacy change is not complete until you sync the relevant docs per the Documentation Sync Rules in `CLAUDE.md`:

- `README.md` and `README-zh-CN.md` (always together)
- `CHROMEWEBSTORE.md` for store-facing changes (listing, assets, permissions, privacy/data use, version history, review notes)
- `landing/privacy.html`, `landing/terms.html`, `landing/pricing.html` when data handling, price, or Pro terms change
- all 7 files under `locales/` for UI strings
- regenerate store screenshots/promo tiles (`pnpm build && pnpm screenshots` / `pnpm promo`) when UI changes
