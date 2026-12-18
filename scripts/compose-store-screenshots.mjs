// Composes the captured extension UI into 1280x800 Chrome Web Store screenshots.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const COPY = {
  en: {
    outDir: 'promo/screenshots',
    brand: 'QR Code Generator for Chrome',
    s1: {
      eyebrow: 'Chromium-style QR codes · v2.0',
      title: 'QR codes, back in your address bar.',
      lead: 'Generate Chromium-style QR codes for any page or text — round modules, rounded finder patterns, and the Chrome dinosaur in the middle.',
      checks: [
        'One click on the toolbar icon',
        'Press <span class="kbd">Alt</span> + <span class="kbd">Shift</span> + <span class="kbd">Q</span>',
        'Right-click a page or selected text',
        'Type <span class="kbd">qr</span> in the address bar'
      ]
    },
    s2: {
      eyebrow: 'Style customization · Free',
      title: 'Make every QR code yours.',
      lead: 'Pick module shape, locator style, and foreground &amp; background colors — then add your own center logo.',
      checks: [
        'Circles or squares',
        'Rounded or square corners',
        'Custom colors &amp; logo upload'
      ],
      livePreview: 'Live preview',
      cards: [
        { label: 'Modules', value: 'Circles or squares' },
        { label: 'Locators', value: 'Rounded or square' },
        { label: 'Colors &amp; logo', value: 'Make it match your brand' }
      ]
    },
    s3: {
      eyebrow: 'Pro feature · High-resolution export',
      title: 'Crisp at any size.',
      lead: 'Download PNG at 1×, 2× or 4× — rendered natively at the target resolution, not upscaled. Or export clean, scalable SVG.',
      stats: [
        { big: '2×', small: '900 × 900 px PNG' },
        { big: '4×', small: '1800 × 1800 px PNG' },
        { big: 'SVG', small: 'Scalable vector export' }
      ],
      checks: [
        'Native rendering keeps every module sharp',
        'PNG 1× download stays free',
        'Included with QR Pro — one-time $9.99'
      ],
      badge: 'PRO FEATURE'
    },
    s4: {
      eyebrow: 'QR Pro · One-time $9.99',
      title: 'More with Pro.',
      lead: 'A one-time upgrade for frequent QR work — unlock the pro tools with no subscription and no auto-renewal.',
      checks: [
        'Batch generation — one QR per line, as ZIP',
        'Contact (vCard) &amp; calendar-event QR codes',
        'SVG + 2× / 4× high-resolution PNG export',
        '500-item searchable history'
      ],
      footer: 'Everything in Free, plus the tools above.',
      tiles: [
        { title: 'Batch generation', desc: 'One QR per line → ZIP download' },
        { title: 'Contact QR (vCard)', desc: 'Share details with one scan' },
        { title: 'Calendar event QR', desc: 'Add events to the calendar' },
        { title: 'Searchable history', desc: 'Pro keeps the last 500 codes' }
      ]
    },
    s5: {
      eyebrow: 'Decode · Shortcuts · Free',
      title: 'Scan, decode, and go faster.',
      lead: 'Read QR codes from a screenshot, a photo, or straight from the current page — then generate yours from wherever you already are.',
      checks: [
        'Decode from an image file',
        'Decode QR codes on the current page',
        'Right-click a page or selected text',
        '<span class="kbd">qr</span> in the address bar &nbsp;·&nbsp; <span class="kbd">Alt</span> + <span class="kbd">Shift</span> + <span class="kbd">Q</span>'
      ],
      omnibox:
        'Generate QR code — press Enter for the current page, or type text first',
      caption:
        'Decoded a QR from an image — copy the text or turn it back into a QR code.'
    }
  },
  'zh-CN': {
    outDir: 'promo/screenshots/zh-cn',
    brand: 'Chrome 二维码生成器',
    s1: {
      eyebrow: 'Chromium 风格二维码 · v2.0',
      title: '二维码，<br>重新回到地址栏。',
      lead: '为任意页面或文本生成 Chromium 风格二维码 —— 圆形模块、圆角定位图案，中间还有标志性的 Chrome 小恐龙。',
      checks: [
        '点击工具栏图标，一键生成',
        '按下 <span class="kbd">Alt</span> + <span class="kbd">Shift</span> + <span class="kbd">Q</span>',
        '右键点击页面或选中的文本',
        '在地址栏输入 <span class="kbd">qr</span>'
      ]
    },
    s2: {
      eyebrow: '样式自定义 · 免费',
      title: '打造专属于你的二维码。',
      lead: '自由选择模块形状、定位角样式以及前景色和背景色，还能上传自定义中心 Logo。',
      checks: [
        '圆形或方形模块',
        '圆角或直角定位图案',
        '自定义颜色与 Logo 上传'
      ],
      livePreview: '实时预览',
      cards: [
        { label: '模块形状', value: '圆形或方形' },
        { label: '定位角', value: '圆角或直角' },
        { label: '颜色与 Logo', value: '匹配你的品牌' }
      ]
    },
    s3: {
      eyebrow: 'Pro 功能 · 高清导出',
      title: '任意尺寸，依然清晰。',
      lead: '支持 1×、2×、4× PNG 下载 —— 按目标分辨率原生渲染，绝非简单放大；也可导出可缩放的 SVG。',
      stats: [
        { big: '2×', small: '900 × 900 px PNG' },
        { big: '4×', small: '1800 × 1800 px PNG' },
        { big: 'SVG', small: '可缩放矢量导出' }
      ],
      checks: [
        '原生渲染，每个模块都清晰锐利',
        '1× PNG 下载永久免费',
        '包含在 QR Pro 中 —— 一次买断 $9.99'
      ],
      badge: 'PRO 功能'
    },
    s4: {
      eyebrow: 'QR Pro · 一次买断 $9.99',
      title: 'Pro，解锁更多。',
      lead: '专为高频二维码场景打造的一次性升级 —— 无订阅、不自动续费，一次解锁全部 Pro 工具。',
      checks: [
        '批量生成 —— 每行一项，打包 ZIP 下载',
        '联系人 (vCard) 与日历事件二维码',
        'SVG 与 2× / 4× 高清 PNG 导出',
        '500 条可搜索历史记录'
      ],
      footer: '包含免费版全部功能，以及以上 Pro 工具。',
      tiles: [
        { title: '批量生成', desc: '每行一项 → 打包 ZIP 下载' },
        { title: '联系人二维码 (vCard)', desc: '扫一扫即可保存联系方式' },
        { title: '日历事件二维码', desc: '扫码即可添加到日历' },
        { title: '可搜索历史', desc: 'Pro 保留最近 500 条记录' }
      ]
    },
    s5: {
      eyebrow: '解码 · 快捷方式 · 免费',
      title: '扫码、解码，<br>快人一步。',
      lead: '从截图、照片，或直接在当前页面读取二维码 —— 无论在哪里，都能随手生成你的二维码。',
      checks: [
        '从图片文件解码',
        '解码当前页面中的二维码',
        '右键点击页面或选中的文本',
        '地址栏输入 <span class="kbd">qr</span> &nbsp;·&nbsp; <span class="kbd">Alt</span> + <span class="kbd">Shift</span> + <span class="kbd">Q</span>'
      ],
      omnibox: '生成二维码 — 回车生成当前页面，或先输入文本',
      caption: '从图片中解码二维码 —— 复制文本，或重新生成二维码。'
    }
  }
}

const dataUrl = (file) =>
  `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`
const ICON = dataUrl(path.join(ROOT, 'public/icon/128.png'))

// Runtime state for the CLI renderer. `heroReferenceHtml()` below is pure and
// does not depend on either value.
let COPY_STRINGS = null
let CAPTURES = ''
const cap = (name) => dataUrl(path.join(CAPTURES, name))

const TICK = `<span class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.2 4L19 7"/></svg></span>`

const CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1280px; height: 800px; overflow: hidden; }
  body { font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
  .slide { position: relative; width: 1280px; height: 800px; overflow: hidden; }
  .light { color: #16181d; background: radial-gradient(1000px 680px at 96% 4%, rgba(26,115,232,.17), transparent 62%), radial-gradient(760px 520px at 4% 100%, rgba(52,168,83,.10), transparent 62%), linear-gradient(135deg, #f1f6ff 0%, #fafcff 52%, #ffffff 100%); }
  .dark { color: #f6f9ff; background: radial-gradient(900px 640px at 88% 10%, rgba(66,133,244,.32), transparent 62%), radial-gradient(660px 500px at 4% 100%, rgba(52,168,83,.16), transparent 62%), linear-gradient(150deg, #0a1120 0%, #0f1a30 54%, #0b1425 100%); }
  .zh { font-family: "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  .brand { display: flex; align-items: center; gap: 12px; font-size: 17px; font-weight: 650; letter-spacing: -.01em; color: #3b4250; }
  .brand img { width: 30px; height: 30px; border-radius: 8px; }
  .dark .brand { color: #b9c7df; }
  .zh .brand { letter-spacing: 0; }
  .eyebrow { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 999px; font-size: 13px; font-weight: 750; letter-spacing: .13em; text-transform: uppercase; color: #1a73e8; background: rgba(26,115,232,.09); border: 1px solid rgba(26,115,232,.16); }
  .dark .eyebrow { color: #8ab4f8; background: rgba(138,180,248,.10); border-color: rgba(138,180,248,.22); }
  .zh .eyebrow { letter-spacing: .06em; text-transform: none; }
  h1 { font-size: 64px; line-height: 1.04; letter-spacing: -.038em; font-weight: 800; }
  .zh h1 { line-height: 1.16; letter-spacing: 0; }
  .lead { font-size: 21px; line-height: 48px; line-height: 1.48; color: #4c5364; }
  .dark .lead { color: #b6c2d9; }
  .zh .lead { line-height: 1.62; }
  .checklist { display: flex; flex-direction: column; gap: 15px; }
  .check { display: flex; align-items: center; gap: 13px; font-size: 19px; font-weight: 520; color: #2a2f3a; line-height: 1.35; }
  .dark .check { color: #dbe6fb; }
  .zh .check { line-height: 1.45; }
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

const checkRow = (html) =>
  `<div class="check">${TICK}<span>${html}</span></div>`

// The left-hand hero column (brand, eyebrow, headline, lead, checklist) is the
// single source of truth for both the store hero screenshot and the demo
// video's 0:00 landing frame (see heroReferenceHtml and record-demo.mjs).
const heroColumn = (s, brand) => `
  <div style="position:absolute; left:72px; top:68px; width:560px;">
    <div class="brand"><img src="${ICON}" alt=""><span>${brand}</span></div>
    <div class="eyebrow" style="margin-top:42px;">${s.eyebrow}</div>
    <h1 style="margin-top:22px;">${s.title}</h1>
    <p class="lead" style="margin-top:22px; max-width:545px;">${s.lead}</p>
    <div class="checklist" style="margin-top:34px;">
      ${s.checks.map(checkRow).join('\n      ')}
    </div>
  </div>`

const slide1 = (s) => `
<div class="slide light">
  <div class="orb" style="width:520px;height:520px;right:-180px;top:-230px;background:radial-gradient(circle, rgba(26,115,232,.22), transparent 65%);"></div>
  <div class="orb" style="width:380px;height:380px;right:280px;bottom:-210px;background:radial-gradient(circle, rgba(52,168,83,.16), transparent 65%);"></div>
  ${heroColumn(s, COPY_STRINGS.brand)}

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

const slide2 = (s) => `
<div class="slide light">
  <div class="orb" style="width:520px;height:520px;left:-240px;bottom:-260px;background:radial-gradient(circle, rgba(26,115,232,.16), transparent 65%);"></div>
  <div style="position:absolute; left:64px; top:68px; width:380px;">
    <div class="brand"><img src="${ICON}" alt=""><span>${COPY_STRINGS.brand}</span></div>
    <div class="eyebrow" style="margin-top:38px;">${s.eyebrow}</div>
    <h1 style="margin-top:22px; font-size:58px;">${s.title}</h1>
    <p class="lead" style="margin-top:20px; font-size:20px;">${s.lead}</p>
    <div class="checklist" style="margin-top:30px; gap:13px;">
      ${s.checks.map((c) => checkRow(c).replace('class="check"', 'class="check" style="font-size:18px;"')).join('\n      ')}
    </div>
  </div>

  <div style="position:absolute; left:438px; top:316px;">
    <div style="position:absolute; left:0; top:-34px; white-space:nowrap; font-size:12px; font-weight:750; letter-spacing:.08em; text-transform:uppercase; color:#1a73e8;">${s.livePreview}</div>
    <img class="popup-shot" src="${cap('popup_styled.png')}" alt="" style="width:238px; height:auto; position:relative;">
  </div>

  <div style="position:absolute; left:664px; top:86px; width:562px; border-radius:22px; background:#fff; padding:10px; box-shadow: 0 34px 80px rgba(17,57,128,.20), 0 4px 14px rgba(17,57,128,.10); border:1px solid rgba(255,255,255,.9);">
    <img src="${cap('options_card.png')}" alt="" style="display:block; width:540px; height:auto; border-radius:14px;">
  </div>

  <div style="position:absolute; left:664px; top:576px; width:562px; display:flex; gap:14px;">
    ${s.cards
      .map(
        (
          card
        ) => `<div style="flex:1; background:#fff; border-radius:16px; padding:14px 16px; box-shadow:0 14px 34px rgba(17,57,128,.10); border:1px solid rgba(26,115,232,.10);">
      <div style="font-size:13px; font-weight:750; color:#1a73e8; letter-spacing:.06em; text-transform:uppercase;">${card.label}</div>
      <div style="margin-top:6px; font-size:19px; font-weight:700; color:#202124;">${card.value}</div>
    </div>`
      )
      .join('\n    ')}
  </div>
</div>`

const slide3 = (s) => `
<div class="slide dark">
  <div class="orb" style="width:620px;height:620px;right:-160px;top:-180px;background:radial-gradient(circle, rgba(66,133,244,.30), transparent 65%);"></div>
  <div class="orb" style="width:420px;height:420px;left:-200px;bottom:-180px;background:radial-gradient(circle, rgba(52,168,83,.18), transparent 65%);"></div>

  <div style="position:absolute; left:68px; top:68px; width:540px;">
    <div class="brand"><img src="${ICON}" alt=""><span>${COPY_STRINGS.brand}</span></div>
    <div class="eyebrow" style="margin-top:40px;">${s.eyebrow}</div>
    <h1 style="margin-top:22px;">${s.title}</h1>
    <p class="lead" style="margin-top:20px; max-width:520px;">${s.lead}</p>
    <div style="display:flex; gap:14px; margin-top:32px; width:530px;">
      ${s.stats
        .map(
          (stat) =>
            `<div class="stat"><div class="big">${stat.big}</div><div class="small">${stat.small}</div></div>`
        )
        .join('\n      ')}
    </div>
    <div class="checklist" style="margin-top:32px;">
      ${s.checks.map(checkRow).join('\n      ')}
    </div>
  </div>

  <div style="position:absolute; left:820px; top:78px; width:412px; height:652px; border-radius:34px; background:linear-gradient(160deg, rgba(255,255,255,.10), rgba(255,255,255,.035)); border:1px solid rgba(255,255,255,.14); box-shadow: 0 40px 100px rgba(0,0,0,.35);"></div>
  <img class="popup-shot" src="${cap('popup_menu.png')}" alt="" style="position:absolute; left:850px; top:104px; width:352px; height:auto;">
  <div style="position:absolute; left:1056px; top:52px; transform:rotate(3deg); padding:8px 16px; border-radius:12px; background:#8ff0b0; color:#0b3d1f; font-size:15px; font-weight:800; letter-spacing:.06em; box-shadow:0 10px 24px rgba(0,0,0,.3);">${s.badge}</div>
</div>`

const tile = (item) => `
  <div class="tile">
    <img src="${cap(item.file)}" alt="">
    <div class="title">${item.title}</div>
    <div class="desc">${item.desc}</div>
  </div>`

const slide4 = (s) => `
<div class="slide dark">
  <div class="orb" style="width:560px;height:560px;left:-200px;top:-200px;background:radial-gradient(circle, rgba(66,133,244,.26), transparent 65%);"></div>
  <div class="orb" style="width:520px;height:520px;right:-180px;bottom:-220px;background:radial-gradient(circle, rgba(52,168,83,.16), transparent 65%);"></div>

  <div style="position:absolute; left:68px; top:68px; width:490px;">
    <div class="brand"><img src="${ICON}" alt=""><span>${COPY_STRINGS.brand}</span></div>
    <div class="eyebrow" style="margin-top:40px;">${s.eyebrow}</div>
    <h1 style="margin-top:22px; font-size:62px;">${s.title}</h1>
    <p class="lead" style="margin-top:20px; max-width:475px;">${s.lead}</p>
    <div class="checklist" style="margin-top:32px; gap:14px;">
      ${s.checks.map((c) => checkRow(c).replace('class="check"', 'class="check" style="font-size:18px;"')).join('\n      ')}
    </div>
    <div style="margin-top:30px; display:flex; gap:10px; align-items:center;">
      <span class="pro-tag">PRO</span>
      <span style="font-size:14px; color:#9fb0cc;">${s.footer}</span>
    </div>
  </div>

  <div style="position:absolute; left:600px; top:40px; width:632px; display:grid; grid-template-columns: 1fr 1fr; gap:16px;">
    ${s.tiles
      .map((item, index) =>
        tile({
          ...item,
          file: [
            'popup_batch.png',
            'popup_contact.png',
            'popup_event.png',
            'popup_history.png'
          ][index]
        })
      )
      .join('\n    ')}
  </div>
</div>`

const slide5 = (s) => `
<div class="slide light">
  <div class="orb" style="width:560px;height:560px;right:-200px;bottom:-220px;background:radial-gradient(circle, rgba(26,115,232,.16), transparent 65%);"></div>
  <div style="position:absolute; left:68px; top:68px; width:530px;">
    <div class="brand"><img src="${ICON}" alt=""><span>${COPY_STRINGS.brand}</span></div>
    <div class="eyebrow" style="margin-top:40px;">${s.eyebrow}</div>
    <h1 style="margin-top:22px; font-size:60px;">${s.title}</h1>
    <p class="lead" style="margin-top:20px; max-width:520px;">${s.lead}</p>
    <div class="checklist" style="margin-top:32px;">
      ${s.checks.map(checkRow).join('\n      ')}
    </div>
  </div>

  <div style="position:absolute; left:646px; top:86px; width:566px; height:74px; border-radius:18px; background:#fff; box-shadow:0 20px 48px rgba(17,57,128,.14), 0 2px 6px rgba(17,57,128,.08); border:1px solid rgba(26,115,232,.10); display:flex; align-items:center; padding:0 18px; gap:12px;">
    <span style="width:34px;height:34px;border-radius:50%;background:#e8f0fe;display:flex;align-items:center;justify-content:center;flex:none;"><img src="${ICON}" width="22" height="22" alt=""></span>
    <span style="font-size:21px;font-weight:750;color:#202124;">qr</span>
    <span style="width:1px;height:28px;background:#e0e4ea;"></span>
    <span style="font-size:14.5px;color:#5b6373;line-height:1.3;">${s.omnibox}</span>
  </div>
  <img class="popup-shot" src="${cap('popup_decode.png')}" alt="" style="position:absolute; left:758px; top:194px; width:344px; height:auto;">

  <div style="position:absolute; left:646px; top:744px; width:566px; text-align:center; font-size:13px; color:#6b7384;">${s.caption}</div>
</div>`

const slides = [
  ['01-hero.png', slide1],
  ['02-style-customization.png', slide2],
  ['03-high-res-export.png', slide3],
  ['04-pro-toolkit.png', slide4],
  ['05-decode-shortcuts.png', slide5]
]

// Renders slide 1's hero column exactly as the store screenshot does. Used by
// the demo-video recorder to assert its landing frame matches the listing.
export function heroReferenceHtml(locale) {
  const strings = COPY[locale]
  if (!strings) {
    throw new Error(
      `Unknown locale "${locale}". Expected: ${Object.keys(COPY).join(', ')}`
    )
  }
  const localeClassName = locale === 'en' ? '' : ' zh'
  return `<!DOCTYPE html><html lang="${locale}"><head><meta charset="utf-8"><style>${CSS}</style></head><body><div class="${localeClassName}"><div class="slide light">${heroColumn(strings.s1, strings.brand)}</div></div></body></html>`
}

async function main() {
  const argv = process.argv.slice(2)
  const argValue = (name) => {
    const index = argv.findIndex(
      (arg) => arg === `--${name}` || arg.startsWith(`--${name}=`)
    )
    if (index === -1) return undefined
    const arg = argv[index]
    return arg.includes('=') ? arg.slice(name.length + 3) : argv[index + 1]
  }
  const positional = argv.find(
    (arg, index) => !arg.startsWith('--') && !argv[index - 1]?.startsWith('--')
  )
  const LOCALE = argValue('locale') || 'en'
  COPY_STRINGS = COPY[LOCALE]
  if (!COPY_STRINGS) {
    console.error(
      `Unknown locale "${LOCALE}". Expected: ${Object.keys(COPY).join(', ')}`
    )
    process.exit(1)
  }
  CAPTURES =
    argValue('captures') ||
    positional ||
    path.join(
      os.tmpdir(),
      LOCALE === 'en' ? 'qr-store-captures' : `qr-store-captures-${LOCALE}`
    )
  const OUT_DIR = argValue('out')
    ? path.resolve(ROOT, argValue('out'))
    : path.join(ROOT, COPY_STRINGS.outDir)

  fs.mkdirSync(OUT_DIR, { recursive: true })

  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1
  })

  const localeClassName = LOCALE === 'en' ? '' : ' zh'

  for (const [filename, render] of slides) {
    const s = COPY_STRINGS[`s${Number(filename.slice(0, 2))}`]
    const html = `<!DOCTYPE html><html lang="${LOCALE}"><head><meta charset="utf-8"><style>${CSS}</style></head><body><div class="${localeClassName}">${render(s)}</div></body></html>`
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
        if (el.classList.contains('orb')) continue
        if (r.left < -1 || r.top < -1 || r.right > 1281 || r.bottom > 801) {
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
    })
    if (overflow.length)
      console.log(filename, 'overflow:', JSON.stringify(overflow))
    const output = path.join(OUT_DIR, filename)
    await page.screenshot({ path: output, type: 'png' })
    console.log('composed', path.relative(ROOT, output))
  }

  await browser.close()
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) await main()
