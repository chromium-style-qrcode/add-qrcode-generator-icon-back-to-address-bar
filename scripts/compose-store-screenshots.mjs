// Composes the captured extension UI into 1280x800 Chrome Web Store screenshots.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CAPTURES = process.argv[2] || '/tmp/qr-store-captures'
const OUT_DIR = path.join(ROOT, 'promo/screenshots')

fs.mkdirSync(OUT_DIR, { recursive: true })

const dataUrl = (file) =>
  `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`
const cap = (name) => dataUrl(path.join(CAPTURES, name))
const ICON = dataUrl(path.join(ROOT, 'public/icon/128.png'))

const TICK = `<span class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.2 4L19 7"/></svg></span>`

const CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1280px; height: 800px; overflow: hidden; }
  body { font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
  .slide { position: relative; width: 1280px; height: 800px; overflow: hidden; }
  .light { color: #16181d; background: radial-gradient(1000px 680px at 96% 4%, rgba(26,115,232,.17), transparent 62%), radial-gradient(760px 520px at 4% 100%, rgba(52,168,83,.10), transparent 62%), linear-gradient(135deg, #f1f6ff 0%, #fafcff 52%, #ffffff 100%); }
  .dark { color: #f6f9ff; background: radial-gradient(900px 640px at 88% 10%, rgba(66,133,244,.32), transparent 62%), radial-gradient(660px 500px at 4% 100%, rgba(52,168,83,.16), transparent 62%), linear-gradient(150deg, #0a1120 0%, #0f1a30 54%, #0b1425 100%); }
  .brand { display: flex; align-items: center; gap: 12px; font-size: 17px; font-weight: 650; letter-spacing: -.01em; color: #3b4250; }
  .brand img { width: 30px; height: 30px; border-radius: 8px; }
  .dark .brand { color: #b9c7df; }
  .eyebrow { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 999px; font-size: 13px; font-weight: 750; letter-spacing: .13em; text-transform: uppercase; color: #1a73e8; background: rgba(26,115,232,.09); border: 1px solid rgba(26,115,232,.16); }
  .dark .eyebrow { color: #8ab4f8; background: rgba(138,180,248,.10); border-color: rgba(138,180,248,.22); }
  h1 { font-size: 64px; line-height: 1.04; letter-spacing: -.038em; font-weight: 800; }
  .lead { font-size: 21px; line-height: 48px; line-height: 1.48; color: #4c5364; }
  .dark .lead { color: #b6c2d9; }
  .checklist { display: flex; flex-direction: column; gap: 15px; }
  .check { display: flex; align-items: center; gap: 13px; font-size: 19px; font-weight: 520; color: #2a2f3a; line-height: 1.35; }
  .dark .check { color: #dbe6fb; }
  .tick { width: 26px; height: 26px; flex: none; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: #1a73e8; color: #fff; box-shadow: 0 4px 12px rgba(26,115,232,.32); }
  .tick svg { width: 14px; height: 14px; }
  .kbd { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 7px; background: #fff; border: 1px solid #d9e0eb; box-shadow: 0 1px 0 #cfd6e2; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 15px; font-weight: 600; color: #384152; }
  .popup-shot { display: block; border-radius: 14px; box-shadow: 0 36px 70px rgba(10,30,70,.26), 0 6px 18px rgba(10,30,70,.14); }
  .dark .popup-shot { box-shadow: 0 36px 80px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.07); }
  .pro-tag { display: inline-flex; align-items: center; padding: 5px 10px; border-radius: 999px; font-size: 12px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #0b3d1f; background: #8ff0b0; }
  .orb { position: absolute; border-radius: 50%; pointer-events: none; }
  .stat { flex: 1; padding: 16px 14px; border-radius: 16px; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.12); }
  .stat .big { font-size: 30px; font-weight: 800; letter-spacing: -.02em; color: #8ab4f8; line-height: 1.1; }
  .stat .small { margin-top: 4px; font-size: 13px; color: #9fb0cc; }
  .tile { background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.12); border-radius: 20px; padding: 12px 12px 13px; display: flex; flex-direction: column; align-items: center; }
  .tile img { width: 184px; height: auto; border-radius: 10px; box-shadow: 0 18px 40px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,.06); }
  .tile .title { margin-top: 10px; font-size: 15px; font-weight: 700; color: #f6f9ff; }
  .tile .desc { margin-top: 2px; font-size: 12.5px; color: #9fb0cc; }
`

const slide1 = () => `
<div class="slide light">
  <div class="orb" style="width:520px;height:520px;right:-180px;top:-230px;background:radial-gradient(circle, rgba(26,115,232,.22), transparent 65%);"></div>
  <div class="orb" style="width:380px;height:380px;right:280px;bottom:-210px;background:radial-gradient(circle, rgba(52,168,83,.16), transparent 65%);"></div>
  <div style="position:absolute; left:72px; top:68px; width:560px;">
    <div class="brand"><img src="${ICON}" alt=""><span>QR Code Generator for Chrome</span></div>
    <div class="eyebrow" style="margin-top:42px;">Chromium-style QR codes · v2.0</div>
    <h1 style="margin-top:22px;">QR codes, back in your address bar.</h1>
    <p class="lead" style="margin-top:22px; max-width:545px;">Generate Chromium-style QR codes for any page or text — round modules, rounded finder patterns, and the Chrome dinosaur in the middle.</p>
    <div class="checklist" style="margin-top:34px;">
      <div class="check">${TICK}<span>One click on the toolbar icon</span></div>
      <div class="check">${TICK}<span>Press <span class="kbd">Alt</span> + <span class="kbd">Shift</span> + <span class="kbd">Q</span></span></div>
      <div class="check">${TICK}<span>Right-click a page or selected text</span></div>
      <div class="check">${TICK}<span>Type <span class="kbd">qr</span> in the address bar</span></div>
    </div>
  </div>

  <div style="position:absolute; left:668px; top:72px; width:548px; height:660px; border-radius:22px; background:#fff; border:1px solid rgba(255,255,255,.9); box-shadow: 0 44px 90px rgba(17,57,128,.24), 0 4px 14px rgba(17,57,128,.12); overflow:hidden;">
    <div style="height:56px; background:#f1f3f4; display:flex; align-items:center; padding:0 18px; gap:8px; border-bottom:1px solid #e3e7ec;">
      <span style="width:12px;height:12px;border-radius:50%;background:#ff5f57;"></span>
      <span style="width:12px;height:12px;border-radius:50%;background:#febc2e;"></span>
      <span style="width:12px;height:12px;border-radius:50%;background:#28c840;"></span>
      <div style="flex:1; margin-left:12px; height:34px; background:#fff; border-radius:17px; display:flex; align-items:center; padding:0 8px 0 14px; gap:8px; box-shadow: inset 0 1px 2px rgba(0,0,0,.09); font-size:13px; color:#4a5260; min-width:0;">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#5f6368" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">add-qr-code-generator-icon-back-to-address-bar.dev</span>
        <span style="margin-left:auto; flex:none; width:28px; height:28px; border-radius:50%; background:#e8f0fe; box-shadow:0 0 0 2px #1a73e8; display:flex; align-items:center; justify-content:center;"><img src="${ICON}" width="18" height="18" alt=""></span>
      </div>
    </div>
    <div style="position:relative; height:604px; background: radial-gradient(420px 310px at 50% 8%, #e8f0fe, #f7faff 72%, #ffffff); display:flex; justify-content:center; padding-top:24px;">
      <img class="popup-shot" src="${cap('popup_hero.png')}" alt="" style="width:344px; height:auto;">
    </div>
  </div>
</div>`

const slide2 = () => `
<div class="slide light">
  <div class="orb" style="width:520px;height:520px;left:-240px;bottom:-260px;background:radial-gradient(circle, rgba(26,115,232,.16), transparent 65%);"></div>
  <div style="position:absolute; left:64px; top:68px; width:380px;">
    <div class="brand"><img src="${ICON}" alt=""><span>QR Code Generator for Chrome</span></div>
    <div class="eyebrow" style="margin-top:38px;">Style customization · Free</div>
    <h1 style="margin-top:22px; font-size:58px;">Make every QR code yours.</h1>
    <p class="lead" style="margin-top:20px; font-size:20px;">Pick module shape, locator style, and foreground &amp; background colors — then add your own center logo.</p>
    <div class="checklist" style="margin-top:30px; gap:13px;">
      <div class="check" style="font-size:18px;">${TICK}<span>Circles or squares</span></div>
      <div class="check" style="font-size:18px;">${TICK}<span>Rounded or square corners</span></div>
      <div class="check" style="font-size:18px;">${TICK}<span>Custom colors &amp; logo upload</span></div>
    </div>
  </div>

  <div style="position:absolute; left:438px; top:316px;">
    <div style="position:absolute; left:0; top:-34px; white-space:nowrap; font-size:12px; font-weight:750; letter-spacing:.08em; text-transform:uppercase; color:#1a73e8;">Live preview</div>
    <img class="popup-shot" src="${cap('popup_styled.png')}" alt="" style="width:238px; height:auto; position:relative;">
  </div>

  <div style="position:absolute; left:664px; top:86px; width:562px; border-radius:22px; background:#fff; padding:10px; box-shadow: 0 34px 80px rgba(17,57,128,.20), 0 4px 14px rgba(17,57,128,.10); border:1px solid rgba(255,255,255,.9);">
    <img src="${cap('options_card.png')}" alt="" style="display:block; width:540px; height:auto; border-radius:14px;">
  </div>

  <div style="position:absolute; left:664px; top:576px; width:562px; display:flex; gap:14px;">
    <div style="flex:1; background:#fff; border-radius:16px; padding:14px 16px; box-shadow:0 14px 34px rgba(17,57,128,.10); border:1px solid rgba(26,115,232,.10);">
      <div style="font-size:13px; font-weight:750; color:#1a73e8; letter-spacing:.06em; text-transform:uppercase;">Modules</div>
      <div style="margin-top:6px; font-size:19px; font-weight:700; color:#202124;">Circles or squares</div>
    </div>
    <div style="flex:1; background:#fff; border-radius:16px; padding:14px 16px; box-shadow:0 14px 34px rgba(17,57,128,.10); border:1px solid rgba(26,115,232,.10);">
      <div style="font-size:13px; font-weight:750; color:#1a73e8; letter-spacing:.06em; text-transform:uppercase;">Locators</div>
      <div style="margin-top:6px; font-size:19px; font-weight:700; color:#202124;">Rounded or square</div>
    </div>
    <div style="flex:1; background:#fff; border-radius:16px; padding:14px 16px; box-shadow:0 14px 34px rgba(17,57,128,.10); border:1px solid rgba(26,115,232,.10);">
      <div style="font-size:13px; font-weight:750; color:#1a73e8; letter-spacing:.06em; text-transform:uppercase;">Colors &amp; logo</div>
      <div style="margin-top:6px; font-size:19px; font-weight:700; color:#202124;">Make it match your brand</div>
    </div>
  </div>
</div>`

const slide3 = () => `
<div class="slide dark">
  <div class="orb" style="width:620px;height:620px;right:-160px;top:-180px;background:radial-gradient(circle, rgba(66,133,244,.30), transparent 65%);"></div>
  <div class="orb" style="width:420px;height:420px;left:-200px;bottom:-180px;background:radial-gradient(circle, rgba(52,168,83,.18), transparent 65%);"></div>

  <div style="position:absolute; left:68px; top:68px; width:540px;">
    <div class="brand"><img src="${ICON}" alt=""><span>QR Code Generator for Chrome</span></div>
    <div class="eyebrow" style="margin-top:40px;">Pro feature · High-resolution export</div>
    <h1 style="margin-top:22px;">Crisp at any size.</h1>
    <p class="lead" style="margin-top:20px; max-width:520px;">Download PNG at 1×, 2× or 4× — rendered natively at the target resolution, not upscaled. Or export clean, scalable SVG.</p>
    <div style="display:flex; gap:14px; margin-top:32px; width:530px;">
      <div class="stat"><div class="big">2×</div><div class="small">900 × 900 px PNG</div></div>
      <div class="stat"><div class="big">4×</div><div class="small">1800 × 1800 px PNG</div></div>
      <div class="stat"><div class="big">SVG</div><div class="small">Scalable vector export</div></div>
    </div>
    <div class="checklist" style="margin-top:32px;">
      <div class="check">${TICK}<span>Native rendering keeps every module sharp</span></div>
      <div class="check">${TICK}<span>PNG 1× download stays free</span></div>
      <div class="check">${TICK}<span>Included with QR Pro — one-time $9.99</span></div>
    </div>
  </div>

  <div style="position:absolute; left:820px; top:78px; width:412px; height:652px; border-radius:34px; background:linear-gradient(160deg, rgba(255,255,255,.10), rgba(255,255,255,.035)); border:1px solid rgba(255,255,255,.14); box-shadow: 0 40px 100px rgba(0,0,0,.35);"></div>
  <img class="popup-shot" src="${cap('popup_menu.png')}" alt="" style="position:absolute; left:850px; top:104px; width:352px; height:auto;">
  <div style="position:absolute; left:1056px; top:52px; transform:rotate(3deg); padding:8px 16px; border-radius:12px; background:#8ff0b0; color:#0b3d1f; font-size:15px; font-weight:800; letter-spacing:.06em; box-shadow:0 10px 24px rgba(0,0,0,.3);">PRO FEATURE</div>
</div>`

const tile = (file, title, desc) => `
  <div class="tile">
    <img src="${cap(file)}" alt="">
    <div class="title">${title}</div>
    <div class="desc">${desc}</div>
  </div>`

const slide4 = () => `
<div class="slide dark">
  <div class="orb" style="width:560px;height:560px;left:-200px;top:-200px;background:radial-gradient(circle, rgba(66,133,244,.26), transparent 65%);"></div>
  <div class="orb" style="width:520px;height:520px;right:-180px;bottom:-220px;background:radial-gradient(circle, rgba(52,168,83,.16), transparent 65%);"></div>

  <div style="position:absolute; left:68px; top:68px; width:490px;">
    <div class="brand"><img src="${ICON}" alt=""><span>QR Code Generator for Chrome</span></div>
    <div class="eyebrow" style="margin-top:40px;">QR Pro · One-time $9.99</div>
    <h1 style="margin-top:22px; font-size:62px;">More with Pro.</h1>
    <p class="lead" style="margin-top:20px; max-width:475px;">A one-time upgrade for frequent QR work — unlock the pro tools with no subscription and no auto-renewal.</p>
    <div class="checklist" style="margin-top:32px; gap:14px;">
      <div class="check" style="font-size:18px;">${TICK}<span>Batch generation — one QR per line, as ZIP</span></div>
      <div class="check" style="font-size:18px;">${TICK}<span>Contact (vCard) &amp; calendar-event QR codes</span></div>
      <div class="check" style="font-size:18px;">${TICK}<span>SVG + 2× / 4× high-resolution PNG export</span></div>
      <div class="check" style="font-size:18px;">${TICK}<span>500-item searchable history</span></div>
    </div>
    <div style="margin-top:30px; display:flex; gap:10px; align-items:center;">
      <span class="pro-tag">PRO</span>
      <span style="font-size:14px; color:#9fb0cc;">Everything in Free, plus the tools above.</span>
    </div>
  </div>

  <div style="position:absolute; left:600px; top:40px; width:632px; display:grid; grid-template-columns: 1fr 1fr; gap:16px;">
    ${tile('popup_batch.png', 'Batch generation', 'One QR per line → ZIP download')}
    ${tile('popup_contact.png', 'Contact QR (vCard)', 'Share details with one scan')}
    ${tile('popup_event.png', 'Calendar event QR', 'Add events to the calendar')}
    ${tile('popup_history.png', 'Searchable history', 'Pro keeps the last 500 codes')}
  </div>
</div>`

const slide5 = () => `
<div class="slide light">
  <div class="orb" style="width:560px;height:560px;right:-200px;bottom:-220px;background:radial-gradient(circle, rgba(26,115,232,.16), transparent 65%);"></div>
  <div style="position:absolute; left:68px; top:68px; width:530px;">
    <div class="brand"><img src="${ICON}" alt=""><span>QR Code Generator for Chrome</span></div>
    <div class="eyebrow" style="margin-top:40px;">Decode · Shortcuts · Free</div>
    <h1 style="margin-top:22px; font-size:60px;">Scan, decode, and go faster.</h1>
    <p class="lead" style="margin-top:20px; max-width:520px;">Read QR codes from a screenshot, a photo, or straight from the current page — then generate yours from wherever you already are.</p>
    <div class="checklist" style="margin-top:32px;">
      <div class="check">${TICK}<span>Decode from an image file</span></div>
      <div class="check">${TICK}<span>Decode QR codes on the current page</span></div>
      <div class="check">${TICK}<span>Right-click a page or selected text</span></div>
      <div class="check">${TICK}<span><span class="kbd">qr</span> in the address bar &nbsp;·&nbsp; <span class="kbd">Alt</span> + <span class="kbd">Shift</span> + <span class="kbd">Q</span></span></div>
    </div>
  </div>

  <div style="position:absolute; left:646px; top:86px; width:566px; height:74px; border-radius:18px; background:#fff; box-shadow:0 20px 48px rgba(17,57,128,.14), 0 2px 6px rgba(17,57,128,.08); border:1px solid rgba(26,115,232,.10); display:flex; align-items:center; padding:0 18px; gap:12px;">
    <span style="width:34px;height:34px;border-radius:50%;background:#e8f0fe;display:flex;align-items:center;justify-content:center;flex:none;"><img src="${ICON}" width="22" height="22" alt=""></span>
    <span style="font-size:21px;font-weight:750;color:#202124;">qr</span>
    <span style="width:1px;height:28px;background:#e0e4ea;"></span>
    <span style="font-size:14.5px;color:#5b6373;line-height:1.3;">Generate QR code — press Enter for the current page, or type text first</span>
  </div>
  <img class="popup-shot" src="${cap('popup_decode.png')}" alt="" style="position:absolute; left:758px; top:194px; width:344px; height:auto;">

  <div style="position:absolute; left:646px; top:744px; width:566px; text-align:center; font-size:13px; color:#6b7384;">Decoded a QR from an image — copy the text or turn it back into a QR code.</div>
</div>`

const slides = [
  ['01-hero.png', slide1],
  ['02-style-customization.png', slide2],
  ['03-high-res-export.png', slide3],
  ['04-pro-toolkit.png', slide4],
  ['05-decode-shortcuts.png', slide5]
]

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1
})

for (const [filename, render] of slides) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${render()}</body></html>`
  await page.setContent(html, { waitUntil: 'load' })
  await page.evaluate(() =>
    Promise.all(Array.from(document.images).map((img) => img.decode()))
  )
  // Verify that no element overflows the 1280x800 canvas.
  const overflow = await page.evaluate(() => {
    const bad = []
    for (const el of document.querySelectorAll('.slide *')) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      if (r.left < -1 || r.top < -1 || r.right > 1281 || r.bottom > 801) {
        bad.push({
          tag: el.tagName,
          cls: el.className && el.className.toString().slice(0, 40),
          box: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]
        })
      }
    }
    return bad.slice(0, 10)
  })
  if (overflow.length) console.log(filename, 'overflow:', JSON.stringify(overflow))
  const output = path.join(OUT_DIR, filename)
  await page.screenshot({ path: output, type: 'png' })
  console.log('composed', filename)
}

await browser.close()
