# Add QR Code Generator Icon Back To Address Bar

A Chrome extension that brings back the QR code generator functionality to your browser's address bar with Chromium-style QR codes featuring the iconic Chrome dinosaur. Core features are free, with an optional one-time QR Pro upgrade.

## 🌟 Features

- **Chromium-Style QR Codes**: Generates QR codes with the exact same styling as Chrome's native implementation
- **Chrome Dinosaur Center**: Features the beloved Chrome dinosaur in the center of QR codes (or upload your own logo, or hide it)
- **Instant Generation**: Automatically generates QR codes for the current page URL
- **Custom Text Support**: Create QR codes for any text or URL you enter
- **Style Customization**: Choose module shape (circles/squares), locator style (rounded/square), foreground/background colors, and a custom center logo
- **One-Click Copy**: Copy QR codes to clipboard as high-quality PNG images
- **Easy Download**: Download QR codes with smart filename generation, including native-rendered PNG 2×/4× and SVG export with Pro
- **Perfect Sizing**: Matches Chrome's exact QR code dimensions and styling
- **QR Decoding**: Upload an image or read QR codes directly on the current page
- **Generation History**: Search, revisit, copy, and re-download recently generated QR codes (50 items free, 500 with Pro)
- **Shortcuts & Integration**: Right-click any page or selection, type `qr` in the address bar, or press `Alt+Shift+Q`
- **QR Pro**: One-time $9.99 upgrade — SVG export, high-resolution PNG (2×/4×), batch generation (ZIP), contact (vCard) and calendar-event QR codes, and a 500-item history
- **Dark Mode Support**: Seamlessly integrates with your browser's theme
- **Privacy First**: QR generation and decoding run entirely on-device; no analytics, tracking, or accounts
- **7 Locales**: English, 简体中文, 繁體中文, 日本語, Português (Brasil), Français, हिन्दी

## 💎 Free vs Pro

| Feature                                                    | Free     | Pro (one-time $9.99) |
| ---------------------------------------------------------- | -------- | -------------------- |
| QR codes for the current page or any text                  | ✅       | ✅                   |
| Copy & download PNG (1×)                                   | ✅       | ✅                   |
| Style customization & custom center logo                   | ✅       | ✅                   |
| QR decoding (uploaded image + current page)                | ✅       | ✅                   |
| Keyboard shortcut, right-click menu & `qr` omnibox command | ✅       | ✅                   |
| Generation history                                         | 50 items | 500 items            |
| High-resolution PNG export (2× / 4×)                       | —        | ✅                   |
| SVG vector export                                          | —        | ✅                   |
| Batch generation (one item per line → ZIP)                 | —        | ✅                   |
| Contact (vCard) & calendar-event QR codes                  | —        | ✅                   |

Pro is a one-time purchase (no subscription, no auto-renewal), handled by Waffo Pancake as merchant of record. After checkout, retrieve your license key with your purchase email on the [activation page](https://add-qr-code-generator-icon-back-to-address-bar.dev/activate.html), then enter it under **Options → Pro License**. A license can be activated on up to 3 devices; deactivating a device frees the slot.

## 🚀 Installation

### From Chrome Web Store

You can install the extension directly from the [Chrome Web Store](https://chromewebstore.google.com/detail/add-qr-code-generator-ico/kacblhilkacgfnkjfodalohcnllcgmjd).

### Manual Installation (Development)

1. **Clone the repository**

   ```bash
   git clone https://github.com/chromium-style-qrcode/add-qrcode-generator-icon-back-to-address-bar.git
   cd add-qrcode-generator-icon-back-to-address-bar
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Build the extension**

   ```bash
   pnpm build
   ```

4. **Load in Chrome**
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" in the top right
   - Click "Load unpacked" and select the `.output/chrome-mv3` folder

## 🎯 Usage

1. **Open the popup**: Click the toolbar icon, press `Alt+Shift+Q`, right-click a page or selected text, or type `qr` in the address bar and press Enter.
2. **Auto-Fill Current URL**: The extension automatically loads the current page's URL (on restricted `chrome://` pages, enter text manually — a hint is shown).
3. **Encode anything**: Replace the input with any text or URL. With Pro, switch the content type to create contact (vCard) or calendar-event QR codes.
4. **Customize the style**: Open the extension options to change module shape, locator style, colors, and the center logo (default dinosaur, custom upload, or none).
5. **Copy to Clipboard / Download**: Click **Copy** to copy the PNG, or **Download** to save it with a smart filename. The download menu offers PNG 1× (free) plus native-rendered PNG 2×/4× and SVG (Pro).
6. **Decode QR codes**: Use the **Decode** tab to read a QR code from an uploaded image or directly from the current page.
7. **History & Batch**: The **History** tab lists recently generated codes (searchable; 50 free / 500 Pro). The **Batch** tab exports one QR code per line as a ZIP (Pro).
8. **Activate Pro (optional)**: Buy a license on the [pricing page](https://add-qr-code-generator-icon-back-to-address-bar.dev/pricing.html), retrieve the key on the [activation page](https://add-qr-code-generator-icon-back-to-address-bar.dev/activate.html) using your checkout email, then paste it in **Options → Pro License** and click **Activate**.

## 🛠️ Technology Stack

- **Framework**: [WXT](https://wxt.dev/) - Modern web extension framework
- **Frontend**: React 19 + TypeScript
- **Styling**: Tailwind CSS 4 + Radix UI components
- **QR Generation**: WebAssembly module (`@chromium-style-qrcode/generator`) for Chromium-exact QR code generation
- **QR Decoding**: Browser `BarcodeDetector` with a local `jsQR` fallback
- **Batch Export**: `JSZip` (Pro)
- **i18n**: `@wxt-dev/i18n` with 7 locales
- **Tests**: Vitest (unit) + Playwright (e2e and store screenshots)
- **Pro Backend**: Cloudflare Worker + KV license server (`backend/worker.ts`) and static landing pages (`backend/site/worker.ts`)
- **Build System**: Vite + Rollup
- **Package Manager**: pnpm

## 🔧 Development

### Prerequisites

- Node.js ≥ 22.18.0
- pnpm ≥ 12.30.1

### Environment Variables

The project reads these variables from `.env` (defaults are committed):

- `VITE_QRCODE_COMMAND_ID` — command ID for the keyboard shortcut (`show-qrcode`)
- `VITE_QRCODE_SHORTCUT` — suggested shortcut key (`Alt+Shift+Q`)
- `VITE_LICENSE_API` — Pro license server base URL (`https://license.add-qr-code-generator-icon-back-to-address-bar.dev`)
- `VITE_PRICING_URL` — Pro pricing page URL (`https://add-qr-code-generator-icon-back-to-address-bar.dev/pricing.html`)

### Development Commands

```bash
# Start development server
pnpm dev

# Build for production
pnpm build

# Create distribution zip
pnpm zip

# Type checking
pnpm compile

# Unit tests (Vitest)
pnpm test:unit

# E2E tests (Playwright; builds the extension first)
pnpm test:e2e

# All tests
pnpm test

# Format code
pnpm format

# Regenerate CHANGELOG.md from Conventional Commits (full history)
pnpm changelog

# Regenerate English + zh-CN store screenshots and promo tiles (build first)
pnpm screenshots

# Re-capture English UI and recompose promo tiles
pnpm promo
```

Store screenshot scripts require Playwright Chromium once: `pnpm exec playwright install chromium`.

### Project Structure

```tree
src/
├── background.ts          # Context menus, omnibox, keyboard shortcut, uninstall URL
├── qr-scan.content.ts     # On-demand QR decoding from the current page
├── configuration/         # Options page entry
├── popup/                 # Popup entry and main App component
├── components/ui/         # QR canvas, scan, history, batch, license, options UI
├── hooks/                 # use-qrcode.ts, use-dark-mode.ts
├── lib/                   # export, history, license, pro, qr-decode, wasm loaders, utils, types
├── providers/             # Theme provider
├── constant/              # Default QR style configuration
├── styles/                # Global styles
└── types/                 # TypeScript type definitions
locales/                   # 7 locales (en, zh_CN, zh_TW, ja, pt_BR, fr, hi)
landing/                   # Pricing, activation, privacy, terms pages
backend/                   # Cloudflare Worker license server + landing site worker
scripts/                   # Playwright store screenshot and promo tile composers
tests/                     # Vitest unit tests and Playwright e2e tests
promo/                     # Store screenshots and promo tiles
public/                    # Extension icons
```

## 🎨 Features in Detail

### Chromium-Exact QR Generation

The extension uses a WebAssembly module that replicates Chrome's native QR code generation algorithm, ensuring:

- Identical visual appearance to Chrome's built-in QR codes
- Same module styling (circles vs squares)
- Rounded locator patterns
- Exact sizing and margins

### Style Customization

Open the extension options to customize:

- **Module shape**: circles (Chromium default) or squares
- **Locator style**: rounded (Chromium default) or square corner patterns
- **Colors**: foreground and background colors
- **Center logo**: Chrome dinosaur (default), custom uploaded logo, or no logo

### QR Decoding

The **Decode** tab reads QR codes from:

- An uploaded image file
- The current page (on demand; scans images and canvases only after you click **Decode current page**)

Decoding uses the browser's built-in `BarcodeDetector` when available, falling back to the bundled `jsQR` library. Everything happens locally.

### History & Batch

- **History**: Stores recently generated codes locally (`chrome.storage.local`), with search and clear. Free keeps 50 items; Pro keeps up to 500.
- **Batch (Pro)**: Paste one item per line and export a ZIP of PNG QR codes (`qrcodes.zip`).

### QR Pro & Licensing

- **Price**: $9.99 one-time purchase (no subscription, no auto-renewal), handled by Waffo Pancake as merchant of record.
- **Activation**: Retrieve the license key on the [activation page](https://add-qr-code-generator-icon-back-to-address-bar.dev/activate.html) using the checkout email, then activate it in **Options → Pro License**.
- **Devices**: Up to 3 devices per license; deactivating frees the current device.
- **License server**: `backend/worker.ts` (Cloudflare Worker + KV) exposes activate/validate/deactivate/lookup endpoints and issues keys via Waffo webhooks.

### Privacy & Data

- QR generation and decoding (text, URLs, uploaded images, page images) never leave your device.
- `chrome.storage.sync` holds appearance preferences and Pro license status; generation history and a random device identifier stay in `chrome.storage.local`.
- Pro activation sends only the license key and the random device identifier to the license server. See the [privacy policy](https://add-qr-code-generator-icon-back-to-address-bar.dev/privacy.html) for details.

### Smart Filename Generation

Downloaded QR codes automatically get meaningful filenames:

- `qrcode_example.com.png` for domain names (IP addresses fall back to `qrcode_chrome.png`)
- `qrcode_chrome.png` for other text content
- `qrcode_contact.png` for contact (vCard) QR codes and `qrcode_event.png` for calendar-event QR codes
- High-resolution downloads append the scale: `qrcode_example.com@2x.png`, `qrcode_example.com@4x.png`
- Batch export creates `qrcodes.zip` with `qrcode_001.png`, `qrcode_002.png`, …

### Internationalization

The UI and extension name/description are localized for 7 locales: English, 简体中文, 繁體中文, 日本語, Português (Brasil), Français, and हिन्दी.

### Accessibility

- Full keyboard navigation support
- Screen reader compatible
- High contrast mode support
- Proper ARIA labels and descriptions

## 🚀 Releases

This project uses automated releases through GitHub Actions.

### Creating a Release

```bash
# Stable release (publish to store)
pnpm version 1.0.0
git push origin main
git push origin 1.0.0

# Pre-release (GitHub only)
pnpm version prerelease --preid='[alpha｜beta|rc]'
git push origin main
git push origin 1.0.0-alpha.0
```

### Version Types

- **Stable** (1.0.0): GitHub Release + auto-published to Chrome Web Store
- **Alpha/Beta/RC** (1.0.0-alpha.0): GitHub releases only for testing

Store listing metadata lives in [CHROMEWEBSTORE.md](./CHROMEWEBSTORE.md). The release workflow uploads the extension ZIP only; listing text, screenshots, and promo assets are updated manually in the Chrome Web Store dashboard.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

### Development Guidelines

1. Follow the existing code style (`pnpm format`)
2. Add TypeScript types for new features
3. Add tests for new behavior and run `pnpm test`
4. Test on Chrome
5. Update documentation as needed (README, README-zh-CN, and CHROMEWEBSTORE.md for listing changes)

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Chrome team for the original QR code implementation
- [WXT](https://wxt.dev/) for the excellent extension framework
- [Radix UI](https://www.radix-ui.com/) for accessible components
- [Tailwind CSS](https://tailwindcss.com/) for styling utilities
- `@chromium-style-qrcode/generator` for the bundled Chromium-style QR renderer
- [jsQR](https://github.com/cozmo/jsQR) and [JSZip](https://stuk.github.io/jszip/) for local decoding and batch export

## 📞 Support

If you encounter any issues or have questions:

- Open an issue on [GitHub](https://github.com/chromium-style-qrcode/add-qrcode-generator-icon-back-to-address-bar/issues)
