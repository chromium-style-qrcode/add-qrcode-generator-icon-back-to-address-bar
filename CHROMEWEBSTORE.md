# Chrome Web Store Listing — Add QR Code Generator Icon Back To Address Bar

> Last Updated: 2026-12-19

## Store Listing

**Extension Name** [REQUIRED]
Add QR Code Generator Icon Back To Address Bar

**Short Description** [REQUIRED]
Generate Chromium-style QR codes for the current page or any text. Copy, download, SVG export, and batch generation.

**Detailed Description** [REQUIRED]
Bring back the Chromium-style QR code generator to your browser's address bar. This extension recreates the exact look of Chrome's native QR codes — round modules, rounded finder patterns, and the iconic Chrome dinosaur in the center.

Create a QR code in one click for the current page, or type any text or URL. Copy it as a crisp PNG image, download it with a smart filename, or customize the style (module shape, corner style, colors, and custom center logo). Decode QR codes from an uploaded image or directly from the current page. Right-click any page or selection, press Alt+Shift+Q, or type "qr" in the address bar, to create a QR code instantly.

Free features include QR codes for the current page or any text, copy and download as PNG, style customization, right-click and address-bar shortcuts, QR decoding, and a 50-item generation history.

QR Code Generator Pro is a one-time $9.99 purchase (no subscription, no auto-renewal) that unlocks SVG vector export, high-resolution PNG export (2x/4x), batch generation (ZIP), contact (vCard) and calendar-event QR codes, and a 500-item history.

Everything is generated locally on your device. No account, no analytics, no tracking.

**Category** [REQUIRED]
Productivity

**Single Purpose** [REQUIRED]
Generate and read QR codes for the current page or any text.

**Primary Language** [REQUIRED]
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `public/icon/128.png` |
| Screenshot 1 — hero / free | 1280×800 RGB PNG | ✅ Ready | `promo/screenshots/01-hero.png` |
| Screenshot 2 — style customization (free) | 1280×800 RGB PNG | ✅ Ready | `promo/screenshots/02-style-customization.png` |
| Screenshot 3 — high-resolution export (Pro) | 1280×800 RGB PNG | ✅ Ready | `promo/screenshots/03-high-res-export.png` |
| Screenshot 4 — Pro toolkit (Pro) | 1280×800 RGB PNG | ✅ Ready | `promo/screenshots/04-pro-toolkit.png` |
| Screenshot 5 — decode & shortcuts (free) | 1280×800 RGB PNG | ✅ Ready | `promo/screenshots/05-decode-shortcuts.png` |
| Chinese Screenshots (zh-CN) | 1280×800 RGB PNG | ✅ Ready | `promo/screenshots/zh-cn/01-hero.png` … `05-decode-shortcuts.png` |
| Small Promo Tile [RECOMMENDED] | 440×280 | ✅ Ready | `promo/promo_small_440x280.png` |
| Marquee Promo Tile | 1400×560 | ✅ Ready | `promo/promo_large_1400x560.png` |
| Promotional Video (global) | YouTube URL | ✅ Live | https://www.youtube.com/watch?v=PLTQRZ2_G0Q |

Regenerate the screenshots and promo tiles (requires `pnpm exec playwright install chromium` once):

```bash
pnpm screenshots   # English + zh-CN store screenshots and both promo tiles
pnpm promo         # Re-capture the English UI and recompose both promo tiles
```

> Store listing assets (screenshots, promo tiles, demo video) are uploaded manually in the Chrome Web Store dashboard. The GitHub release workflow only uploads and publishes the extension package.

### Screenshot Notes
- Screenshot 1 (hero / free): Composed hero slide with the headline/feature checklist and a browser frame showing the popup generating a Chromium-style QR code for the current page URL.
- Screenshot 2 (style customization / free): "Make every QR code yours." — options style card (module shape, locator style, colors, logo) with a styled live-preview popup and summary cards.
- Screenshot 3 (high-resolution export / Pro): "Crisp at any size." — 2× (900×900 PNG), 4× (1800×1800 PNG), and SVG export stats with the popup's download menu open.
- Screenshot 4 (Pro toolkit / Pro): "More with Pro." — four tiles for batch generation (ZIP), contact (vCard), calendar event, and searchable history, with the one-time $9.99 purchase callout.
- Screenshot 5 (decode & shortcuts / free): "Scan, decode, and go faster." — omnibox `qr` suggestion, decode popup, and shortcut/right-click checklist.
- Chinese screenshots: localized versions of slides 1–5 under `promo/screenshots/zh-cn/`.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| activeTab | permissions | Read the current page's URL to pre-fill the QR code — granted only when the user clicks the icon or uses a context menu item. |
| storage | permissions | Save QR style preferences and Pro license status in `chrome.storage.sync`; save generation history and a random Pro device identifier in `chrome.storage.local`; hold pending context-menu/omnibox input in `chrome.storage.session`. |
| contextMenus | permissions | Add "Create QR code for this page" and "Create QR code for selected text" items to the right-click menu. |
| `<all_urls>` (content script matches) | content_scripts | The "decode from current page" content script (`src/qr-scan.content.ts`) is registered on all URLs so the user can decode a QR code on any page they visit. On load it only registers a message listener; it scans images/canvases only after the user clicks "Decode current page" in the popup. |

> **WASM / CSP note:** The manifest exposes the bundled `wasm/*` resource to `<all_urls>` and sets `script-src 'self' 'wasm-unsafe-eval'` in the extension CSP because QR rendering uses a WebAssembly module bundled in the package (`@chromium-style-qrcode/generator`). No remote code is loaded or executed.

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** Yes — minimal, and only for Pro licensing. The extension itself sends only the Pro license key and a random device identifier to the license server when the user activates, validates, or deactivates Pro. The developer also receives the checkout email address and order reference from Waffo Pancake (merchant of record) in order to issue and support licenses.

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| Personally identifiable info | Yes (checkout email address, stored on the license server) | Yes (received from Waffo Pancake; the activation page also sends it to the license server for key lookup) | Issue, look up, and support the Pro license | No (Waffo Pancake is the merchant of record that collects the email at checkout) |
| Health info | No | No | — | No |
| Financial info | No (payment details are handled solely by Waffo Pancake) | No | — | No (Waffo Pancake processes payment as merchant of record) |
| Authentication info | Yes (Pro license key only, when the user activates or validates Pro) | Yes (to the license server) | Verify and bind the Pro license to up to 3 devices | No |
| Personal communications | No | No | — | No |
| Location | No | No | — | No |
| Web history | No | No | — | No |
| User activity | No | No | — | No |
| Website content | No | No | — | No |

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

### Additional Notes
- QR codes are generated entirely on-device; the text or URL the user encodes and the images decoded never leave the browser. Decoding uses the browser's built-in `BarcodeDetector` or bundled `jsQR` locally.
- `chrome.storage.sync` holds QR style preferences and Pro license status (synced through Google's sync system when enabled). `chrome.storage.local` holds generation history and the random Pro device identifier. `chrome.storage.session` holds pending context-menu/omnibox input for the current browser session.
- Pro purchases are completed on the external Waffo Pancake checkout page (`pancake.waffo.ai`), which acts as merchant of record. The buyer retrieves the license key at `/activate.html` by entering the checkout email (`GET /api/license/lookup?email=...`).
- Pro activation sends only the license key and a random device identifier to the license server (`license.add-qr-code-generator-icon-back-to-address-bar.dev`). The server stores the license key, checkout email, Waffo order reference, and up to 3 bound device IDs; deactivation removes the device ID. Cached Pro status is preserved locally if validation fails (offline grace).
- License records can be reviewed, corrected, or deleted by emailing liuliang@webfrontend.dev, as described in the privacy policy.

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
https://add-qr-code-generator-icon-back-to-address-bar.dev/privacy.html

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]
<!-- [TO CONFIRM] The publisher name as registered in the Chrome Web Store developer account. -->

**Contact Email** [REQUIRED]
liuliang@webfrontend.dev

**Support URL** [RECOMMENDED]
https://github.com/chromium-style-qrcode/add-qrcode-generator-icon-back-to-address-bar/issues

**Homepage URL** [RECOMMENDED]
https://add-qr-code-generator-icon-back-to-address-bar.dev/

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 2.0.3 | 2026-12-19 | Bug fixes: match QR container background to the configured color, contain long history scrolling inside the popup, align zh-CN/demo-video copy with store screenshots. | Published (auto-published via tag) |
| 2.0.2 | 2026-12-17 | Add 2×/4× high-res PNG export; fix QR style rendering (module shape, locator style, style refresh, logo aspect ratio); record history only after the current QR is generated; fix Waffo checkout store slug on the landing page; add store screenshots and narrated demo video. | Published (auto-published via tag) |
| 2.0.1 | 2026-11-20 | Localize the extension name and short description across all 7 languages (`__MSG_extName__` / `__MSG_extDescription__`). | Published (manual upload, CWS update 2026-11-22; tag backfilled) |
| 2.0.0 | 2026-11-19 | Initial 2.0 release: Pro licensing (Waffo Pancake checkout, license server, activation UI), SVG export, batch ZIP export, vCard/calendar QR codes, QR decoding (upload + current page), style customization, right-click context menu, omnibox "qr" command, generation history with search (50 free / 500 Pro), 7-language UI. | Published (manual upload; tag backfilled) |
| 1.6.0 | 2026-02-07 | Add Japanese, Portuguese, French, and Hindi translations. | Published |
| 1.5.0 | 2026-01-24 | Add uninstall feedback form URL. | Published |
| 1.4.0 | 2025-12-12 | Add custom logo upload. | Published |

## Review Notes

### Known Issues / Limitations
- On `chrome://` and other restricted internal pages, the current page URL cannot be read (a Chrome security limitation), so auto-fill is empty; the popup shows a hint and the user can type text manually.
- The "decode current page" content script is registered on all URLs but only scans when the user explicitly clicks "Decode current page" in the popup.
- Pro activation/validation requires network access to `license.add-qr-code-generator-icon-back-to-address-bar.dev`. A cached license status is preserved if validation fails (offline grace). Each license can be activated on up to 3 devices; "Deactivate" frees the current device.
- Pro purchases are completed on the external Waffo Pancake checkout page (merchant of record). The buyer retrieves the license key at `https://add-qr-code-generator-icon-back-to-address-bar.dev/activate.html` using the checkout email.

### Technical Notes for Reviewers
- QR rendering uses a locally bundled WebAssembly module (`wasm/qrcode_bg.wasm` from `@chromium-style-qrcode/generator`); the extension CSP includes `'wasm-unsafe-eval'` for this reason. No remote code is loaded or executed.
- No analytics, tracking, ads, or remote configuration. All QR generation and decoding happen locally.
- Store listing assets (screenshots, promo tiles, demo video) are uploaded manually in the Chrome Web Store dashboard. The GitHub release workflow only uploads and auto-publishes the extension ZIP on version tags (`2.0.2` and `2.0.3` were published this way; `2.0.0` and `2.0.1` were uploaded manually before tag-based releases).

### Rejection History
<!-- None yet. -->
