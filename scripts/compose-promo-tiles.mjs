// Composes the 1400x560 marquee and 440x280 promo tiles from the live UI capture.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const argv = process.argv.slice(2)
const argValue = (name) => {
  const index = argv.findIndex(
    (arg) => arg === `--${name}` || arg.startsWith(`--${name}=`)
  )
  if (index === -1) return undefined
  const arg = argv[index]
  return arg.includes('=') ? arg.slice(name.length + 3) : argv[index + 1]
}
const CAPTURES =
  argValue('captures') || path.join(os.tmpdir(), 'qr-store-captures')
const OUT_DIR = path.join(ROOT, 'promo')

const dataUrl = (file) =>
  `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`
const ICON = dataUrl(path.join(ROOT, 'public/icon/128.png'))
const POPUP = dataUrl(path.join(CAPTURES, 'popup_hero.png'))

const FONT_STACK =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif'

const SHARED_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { overflow: hidden; }
  body { font-family: ${FONT_STACK}; -webkit-font-smoothing: antialiased; }
  .tile { position: relative; overflow: hidden; color: #f5f9ff; background:
    radial-gradient(680px 520px at 88% 4%, rgba(76, 141, 255, .55), transparent 64%),
    radial-gradient(560px 440px at 2% 100%, rgba(52, 168, 83, .30), transparent 64%),
    radial-gradient(420px 320px at 62% 110%, rgba(88, 174, 255, .22), transparent 66%),
    linear-gradient(135deg, #06101f 0%, #0a2044 48%, #0e3270 100%); }
  .dots { position: absolute; inset: 0; opacity: .55; background-image:
    radial-gradient(rgba(255, 255, 255, .16) 1px, transparent 1.2px);
    background-size: 22px 22px;
    -webkit-mask-image: radial-gradient(520px 380px at 92% 12%, #000 0%, transparent 78%);
    mask-image: radial-gradient(520px 380px at 92% 12%, #000 0%, transparent 78%); }
  .ring { position: absolute; border-radius: 50%; border: 1px solid rgba(255, 255, 255, .08); }
  .brand { display: flex; align-items: center; gap: 12px; }
  .icon-tile { display: flex; align-items: center; justify-content: center; flex: none;
    background: linear-gradient(180deg, #ffffff, #eef4ff); border-radius: 12px;
    box-shadow: 0 10px 24px rgba(0, 0, 0, .32), inset 0 0 0 1px rgba(255, 255, 255, .7); }
  .brand-name { font-weight: 700; color: #eaf2ff; letter-spacing: -.01em; white-space: nowrap; }
  .brand-sub { color: #9db4d8; font-weight: 600; white-space: nowrap; }
  .brand-sep { width: 1px; background: rgba(255, 255, 255, .22); }
  h1 { font-weight: 800; letter-spacing: -.038em; line-height: 1.04; color: #ffffff; }
  h1 .accent { background: linear-gradient(92deg, #9cc4ff 0%, #dbe9ff 68%);
    -webkit-background-clip: text; background-clip: text; color: transparent; }
  .sub { color: #b9cbe8; font-weight: 450; }
  .pills { display: flex; align-items: center; }
  .pill { display: inline-flex; align-items: center; gap: 8px; border-radius: 999px;
    background: rgba(255, 255, 255, .075); border: 1px solid rgba(255, 255, 255, .15);
    color: #dbe7fb; font-weight: 600; white-space: nowrap;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .08); }
  .dot { border-radius: 50%; flex: none; }
  .browser { position: absolute; overflow: hidden;
    background: linear-gradient(160deg, rgba(255, 255, 255, .15), rgba(255, 255, 255, .05));
    border: 1px solid rgba(255, 255, 255, .18);
    box-shadow: 0 44px 100px rgba(0, 0, 0, .50), inset 0 1px 0 rgba(255, 255, 255, .18); }
  .browser-bar { display: flex; align-items: center; background: rgba(10, 22, 44, .55); }
  .light { border-radius: 50%; flex: none; }
  .addr { flex: 1; display: flex; align-items: center; background: #ffffff; border-radius: 999px;
    color: #465268; min-width: 0; box-shadow: inset 0 1px 2px rgba(0, 0, 0, .08); }
  .addr-url { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ext-badge { margin-left: auto; flex: none; display: flex; align-items: center; justify-content: center;
    border-radius: 50%; background: #e8f0fe; box-shadow: 0 0 0 2px #1a73e8; }
  .browser-body { display: flex; justify-content: center;
    background: radial-gradient(420px 320px at 50% 10%, #e8f0fe, #f7faff 70%, #ffffff); }
  .popup-shot { display: block; border-radius: 14px;
    box-shadow: 0 26px 54px rgba(10, 30, 70, .30), 0 4px 12px rgba(10, 30, 70, .16); }
  .glow { position: absolute; border-radius: 50%; pointer-events: none; }
`

const LARGE_CSS = `
  .tile { width: 1400px; height: 560px; }
  .left { position: absolute; left: 72px; top: 60px; width: 668px; }
  .icon-tile { width: 44px; height: 44px; }
  .icon-tile img { width: 30px; height: 30px; }
  .brand-name { font-size: 19px; }
  .brand-sep { height: 16px; margin: 0 2px; }
  .brand-sub { font-size: 15px; }
  h1 { margin-top: 40px; font-size: 72px; }
  .sub { margin-top: 22px; font-size: 22px; line-height: 1.5; max-width: 620px; }
  .pills { margin-top: 36px; gap: 12px; }
  .pill { height: 42px; padding: 0 17px; font-size: 15px; }
  .dot { width: 8px; height: 8px; }
  .browser { left: 800px; top: 30px; width: 540px; height: 500px; border-radius: 22px; }
  .browser-bar { height: 52px; padding: 0 16px; gap: 8px; }
  .light { width: 12px; height: 12px; }
  .addr { margin-left: 10px; height: 34px; padding: 0 8px 0 14px; gap: 8px; font-size: 13px; }
  .ext-badge { width: 28px; height: 28px; }
  .ext-badge img { width: 18px; height: 18px; }
  .browser-body { height: 448px; padding-top: 16px; }
  .popup-shot { width: 262px; height: auto; }
  .glow-main { width: 620px; height: 620px; right: -220px; top: -240px;
    background: radial-gradient(circle, rgba(96, 160, 255, .38), transparent 66%); }
  .glow-card { width: 520px; height: 520px; right: 180px; bottom: -300px;
    background: radial-gradient(circle, rgba(52, 168, 83, .22), transparent 68%); }
  .ring-a { width: 520px; height: 520px; right: 60px; top: -180px; }
  .ring-b { width: 760px; height: 760px; right: -80px; top: -300px; }
`

const SMALL_CSS = `
  .tile { width: 440px; height: 280px; }
  .left { position: absolute; left: 26px; top: 24px; width: 232px; }
  .icon-tile { width: 32px; height: 32px; border-radius: 9px; box-shadow: 0 6px 16px rgba(0, 0, 0, .30), inset 0 0 0 1px rgba(255, 255, 255, .7); }
  .icon-tile img { width: 22px; height: 22px; }
  .brand { gap: 10px; }
  .brand-name { font-size: 14.5px; }
  h1 { margin-top: 17px; font-size: 25px; letter-spacing: -.03em; line-height: 1.14; }
  .sub { margin-top: 11px; font-size: 12.5px; line-height: 1.45; max-width: 210px; }
  .pills { margin-top: 16px; gap: 8px; }
  .pill { height: 28px; padding: 0 11px; font-size: 11.5px; gap: 6px; }
  .dot { width: 6px; height: 6px; }
  .browser { left: 272px; top: 26px; width: 148px; height: 228px; border-radius: 18px; }
  .browser-bar { height: 26px; padding: 0 8px; gap: 4px; }
  .light { width: 6px; height: 6px; }
  .addr { display: none; }
  .browser-body { height: 202px; padding-top: 6px; }
  .popup-shot { width: 130px; height: auto; border-radius: 9px; box-shadow: 0 14px 30px rgba(10, 30, 70, .32), 0 2px 6px rgba(10, 30, 70, .16); }
  .glow-main { width: 320px; height: 320px; right: -130px; top: -150px;
    background: radial-gradient(circle, rgba(96, 160, 255, .42), transparent 66%); }
  .glow-card { width: 260px; height: 260px; right: -80px; bottom: -170px;
    background: radial-gradient(circle, rgba(52, 168, 83, .24), transparent 68%); }
  .ring-a { width: 240px; height: 240px; right: -60px; top: -100px; }
  .ring-b { width: 340px; height: 340px; right: -100px; top: -150px; }
`

const LOCK_ICON = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#5f6368" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`

const pills = (items) =>
  items
    .map(
      (item) =>
        `<span class="pill"><span class="dot" style="background:${item.color};"></span>${item.label}</span>`
    )
    .join('\n      ')

const largeHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${SHARED_CSS}${LARGE_CSS}</style></head><body>
<div class="tile">
  <div class="glow glow-main"></div>
  <div class="glow glow-card"></div>
  <div class="ring ring-a"></div>
  <div class="ring ring-b"></div>
  <div class="dots"></div>

  <div class="left">
    <div class="brand">
      <span class="icon-tile"><img src="${ICON}" alt=""></span>
      <span class="brand-name">QR Code Generator</span>
      <span class="brand-sep"></span>
      <span class="brand-sub">for Chrome</span>
    </div>
    <h1>QR codes, back in<br><span class="accent">your address bar.</span></h1>
    <p class="sub">Chromium-style QR codes with round modules, rounded finder patterns, and the iconic Chrome dinosaur — one click from your toolbar.</p>
    <div class="pills">
      ${pills([
        { label: 'One-click generate', color: '#8ab4f8' },
        { label: 'Style customization', color: '#8ff0b0' },
        { label: 'SVG &amp; 4× PNG', color: '#8ab4f8' },
        { label: 'Dark mode', color: '#8ff0b0' }
      ])}
    </div>
  </div>

  <div class="browser">
    <div class="browser-bar">
      <span class="light" style="background:#ff5f57;"></span>
      <span class="light" style="background:#febc2e;"></span>
      <span class="light" style="background:#28c840;"></span>
      <div class="addr">
        ${LOCK_ICON}
        <span class="addr-url">add-qr-code-generator-icon-back-to-address-bar.dev</span>
        <span class="ext-badge"><img src="${ICON}" alt=""></span>
      </div>
    </div>
    <div class="browser-body">
      <img class="popup-shot" src="${POPUP}" alt="">
    </div>
  </div>
</div>
</body></html>`

const smallHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${SHARED_CSS}${SMALL_CSS}</style></head><body>
<div class="tile">
  <div class="glow glow-main"></div>
  <div class="glow glow-card"></div>
  <div class="ring ring-a"></div>
  <div class="ring ring-b"></div>
  <div class="dots"></div>

  <div class="left">
    <div class="brand">
      <span class="icon-tile"><img src="${ICON}" alt=""></span>
      <span class="brand-name">QR Code Generator</span>
    </div>
    <h1>QR codes, back in<br><span class="accent">your address bar.</span></h1>
    <p class="sub">Chromium-style QR codes, free on Chrome.</p>
    <div class="pills">
      ${pills([{ label: 'Chrome Web Store · Free', color: '#8ff0b0' }])}
    </div>
  </div>

  <div class="browser">
    <div class="browser-bar">
      <span class="light" style="background:#ff5f57;"></span>
      <span class="light" style="background:#febc2e;"></span>
      <span class="light" style="background:#28c840;"></span>
    </div>
    <div class="browser-body">
      <img class="popup-shot" src="${POPUP}" alt="">
    </div>
  </div>
</div>
</body></html>`

fs.mkdirSync(OUT_DIR, { recursive: true })

const browser = await chromium.launch({ headless: true })

const render = async (html, width, height, filename) => {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1
  })
  await page.setContent(html, { waitUntil: 'load' })
  await page.evaluate(() =>
    Promise.all(Array.from(document.images).map((img) => img.decode()))
  )
  const overflow = await page.evaluate(
    ({ width, height }) => {
      const bad = []
      for (const el of document.querySelectorAll('.tile *')) {
        const r = el.getBoundingClientRect()
        if (r.width === 0 || r.height === 0) continue
        if (
          el.classList.contains('glow') ||
          el.classList.contains('ring') ||
          el.classList.contains('dots')
        )
          continue
        if (
          r.left < -1 ||
          r.top < -1 ||
          r.right > width + 1 ||
          r.bottom > height + 1
        ) {
          bad.push({
            tag: el.tagName,
            cls: el.className && el.className.toString().slice(0, 40),
            box: [
              Math.round(r.left),
              Math.round(r.top),
              Math.round(r.right),
              Math.round(r.bottom)
            ]
          })
        }
      }
      return bad.slice(0, 10)
    },
    { width, height }
  )
  if (overflow.length)
    console.log(filename, 'overflow:', JSON.stringify(overflow))
  const output = path.join(OUT_DIR, filename)
  await page.screenshot({ path: output, type: 'png' })
  await page.close()
  console.log('composed', path.relative(ROOT, output))
}

await render(largeHtml, 1400, 560, 'promo_large_1400x560.png')
await render(smallHtml, 440, 280, 'promo_small_440x280.png')

await browser.close()
