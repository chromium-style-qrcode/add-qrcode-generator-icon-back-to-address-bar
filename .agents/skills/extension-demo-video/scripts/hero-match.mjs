// Guards the demo video's 0:00 landing frame against drift from the Chrome Web
// Store hero screenshot. The reference is rendered from the real slide 1
// markup + CSS in scripts/compose-store-screenshots.mjs, then copy, line
// breaks, checklist ticks and key computed typography are compared with the
// live stage page.
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.REPO_ROOT || path.resolve(HERE, '../../../..')

// zh-CN deliberately widens the lead column from 545 px to 600 px so the
// sentence wraps into two full lines instead of the store hero's three lines
// (the third line would be just "龙。"). The video frame also carries browser
// chrome and the compare pill, so the extra line does not fit. If the approved
// zh-CN wrap changes, update this allowlist.
const LEAD_WRAP_ALLOWLIST = {
  'zh-CN': [
    [
      '为任意页面或文本生成 Chromium 风格二维码 —— 圆形模块、',
      '圆角定位图案，中间还有标志性的 Chrome 小恐龙。'
    ]
  ]
}

const STYLE_PROPS = {
  brand: [
    'display',
    'alignItems',
    'gap',
    'fontSize',
    'fontWeight',
    'letterSpacing',
    'color'
  ],
  brandIcon: ['width', 'height', 'borderRadius'],
  eyebrow: [
    'display',
    'alignItems',
    'gap',
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'borderRadius',
    'fontSize',
    'fontWeight',
    'lineHeight',
    'letterSpacing',
    'textTransform',
    'color',
    'backgroundColor',
    'borderTopWidth',
    'borderTopStyle',
    'borderTopColor'
  ],
  h1: [
    'fontSize',
    'lineHeight',
    'fontWeight',
    'letterSpacing',
    'color',
    'textAlign'
  ],
  lead: ['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'color'],
  checklist: ['display', 'flexDirection', 'gap'],
  item: [
    'display',
    'alignItems',
    'gap',
    'fontSize',
    'fontWeight',
    'color',
    'lineHeight'
  ],
  tick: [
    'display',
    'alignItems',
    'justifyContent',
    'width',
    'height',
    'borderRadius',
    'backgroundColor',
    'color',
    'boxShadow'
  ],
  tickSvg: ['width', 'height'],
  kbd: [
    'display',
    'alignItems',
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'borderRadius',
    'backgroundColor',
    'borderTopWidth',
    'borderTopStyle',
    'borderTopColor',
    'boxShadow',
    'fontFamily',
    'fontSize',
    'fontWeight',
    'color'
  ]
}

const STAGE_SELECTORS = {
  brandBox: '.page-brand',
  brandText: '#page-brand',
  brandIcon: '.page-brand img',
  eyebrow: '.page-hero .eyebrow',
  h1: '.page-hero h1',
  lead: '.page-hero .lead',
  checklist: '.page-hero .checklist',
  item: '.page-hero .checklist > li',
  label: '.check-text',
  tick: ':scope > .tick',
  tickSvg: 'svg',
  kbd: '.kbd'
}

const REFERENCE_SELECTORS = {
  brandBox: '.brand',
  brandText: '.brand span',
  brandIcon: '.brand img',
  eyebrow: '.eyebrow',
  h1: 'h1',
  lead: '.lead',
  checklist: '.checklist',
  item: '.check',
  label: 'span:not(.tick)',
  tick: ':scope > .tick',
  tickSvg: 'svg',
  kbd: '.kbd'
}

// Runs in the page; must stay self-contained.
const collectHero = ({ cfg, props }) => {
  const norm = (value) => (value || '').replace(/\s+/g, ' ').trim()
  const pick = (el, names) => {
    if (!el) return null
    const cs = getComputedStyle(el)
    const out = {}
    for (const name of names) out[name] = cs[name]
    return out
  }
  const round = (n) => Math.round(n * 100) / 100
  const lineInfo = (el) => {
    const lines = []
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    let node
    while ((node = walker.nextNode())) {
      const text = node.textContent
      for (let i = 0; i < text.length; i++) {
        const range = document.createRange()
        range.setStart(node, i)
        range.setEnd(node, i + 1)
        const r = range.getBoundingClientRect()
        if (r.width === 0 && r.height === 0) continue
        let line = lines.find((l) => Math.abs(l.top - r.top) < 4)
        if (!line) {
          line = { top: r.top, left: r.left, right: r.right, text: '' }
          lines.push(line)
        }
        line.left = Math.min(line.left, r.left)
        line.right = Math.max(line.right, r.right)
        line.text += text[i]
      }
    }
    lines.sort((a, b) => a.top - b.top)
    return lines.map((l) => ({
      text: l.text.replace(/\s+$/u, ''),
      width: round(l.right - l.left)
    }))
  }
  const q = (sel) => document.querySelector(sel)
  const brandBox = q(cfg.brandBox)
  const brandText = q(cfg.brandText)
  const brandIcon = q(cfg.brandIcon)
  const eyebrow = q(cfg.eyebrow)
  const h1 = q(cfg.h1)
  const lead = q(cfg.lead)
  const checklist = q(cfg.checklist)
  const items = Array.from(document.querySelectorAll(cfg.item)).map((item) => {
    const label = item.querySelector(cfg.label)
    const tick = item.querySelector(cfg.tick)
    const svg = tick ? tick.querySelector(cfg.tickSvg) : null
    const kbds = Array.from(item.querySelectorAll(cfg.kbd)).map((kbd) => ({
      text: norm(kbd.textContent),
      style: pick(kbd, props.kbd)
    }))
    return {
      text: norm((label || item).textContent),
      height: round(item.getBoundingClientRect().height),
      style: pick(item, props.item),
      tick: {
        present: Boolean(tick),
        directChild: Boolean(tick && tick.parentElement === item),
        style: pick(tick, props.tick),
        svgPresent: Boolean(svg),
        svgStyle: pick(svg, props.tickSvg)
      },
      kbds
    }
  })
  return {
    copy: {
      brand: norm(brandText && brandText.textContent),
      eyebrow: norm(eyebrow && eyebrow.textContent),
      h1: norm(h1 && h1.textContent),
      h1Lines: h1 ? lineInfo(h1) : [],
      lead: norm(lead && lead.textContent),
      leadLines: lead ? lineInfo(lead) : [],
      checklist: items.map((item) => item.text)
    },
    styles: {
      brand: pick(brandBox, props.brand),
      brandIcon: pick(brandIcon, props.brandIcon),
      eyebrow: pick(eyebrow, props.eyebrow),
      h1: pick(h1, props.h1),
      lead: pick(lead, props.lead),
      checklist: pick(checklist, props.checklist)
    },
    items
  }
}

const compareObjects = (prefix, video, store, diffs) => {
  if (!video || !store) {
    if (video !== store) diffs.push(`${prefix}: missing on one side`)
    return
  }
  const keys = new Set([...Object.keys(video), ...Object.keys(store)])
  for (const key of keys) {
    if (video[key] !== store[key]) {
      diffs.push(
        `${prefix}.${key}: video=${JSON.stringify(video[key])} store=${JSON.stringify(store[key])}`
      )
    }
  }
}

const compareLines = (prefix, videoLines, storeLines, diffs) => {
  const videoTexts = videoLines.map((line) => line.text)
  const storeTexts = storeLines.map((line) => line.text)
  if (videoTexts.length !== storeTexts.length) {
    diffs.push(
      `${prefix} line count: video=${videoTexts.length} (${JSON.stringify(videoTexts)}) store=${storeTexts.length} (${JSON.stringify(storeTexts)})`
    )
    return
  }
  for (let i = 0; i < videoTexts.length; i++) {
    if (videoTexts[i] !== storeTexts[i]) {
      diffs.push(
        `${prefix} line ${i + 1} text: video=${JSON.stringify(videoTexts[i])} store=${JSON.stringify(storeTexts[i])}`
      )
    } else if (Math.abs(videoLines[i].width - storeLines[i].width) > 1) {
      diffs.push(
        `${prefix} line ${i + 1} width: video=${videoLines[i].width}px store=${storeLines[i].width}px`
      )
    }
  }
}

export async function assertHeroMatchesStoreScreenshot({
  stage,
  context,
  lang,
  log = () => {}
}) {
  const composeModule = path.join(
    ROOT,
    'scripts',
    'compose-store-screenshots.mjs'
  )
  const { heroReferenceHtml } = await import(pathToFileURL(composeModule).href)
  const referenceHtml = heroReferenceHtml(lang)

  const reference = await context.newPage()
  let store
  try {
    await reference.setContent(referenceHtml, { waitUntil: 'load' })
    await reference.evaluate(() => document.fonts.ready)
    store = await reference.evaluate(collectHero, {
      cfg: REFERENCE_SELECTORS,
      props: STYLE_PROPS
    })
  } finally {
    await reference.close()
    await stage.bringToFront()
  }
  const video = await stage.evaluate(collectHero, {
    cfg: STAGE_SELECTORS,
    props: STYLE_PROPS
  })

  const diffs = []
  for (const key of ['brand', 'eyebrow', 'h1', 'lead']) {
    if (video.copy[key] !== store.copy[key]) {
      diffs.push(
        `copy.${key}: video=${JSON.stringify(video.copy[key])} store=${JSON.stringify(store.copy[key])}`
      )
    }
  }
  compareLines('h1', video.copy.h1Lines, store.copy.h1Lines, diffs)

  const videoLeadTexts = video.copy.leadLines.map((line) => line.text)
  const storeLeadTexts = store.copy.leadLines.map((line) => line.text)
  if (JSON.stringify(videoLeadTexts) === JSON.stringify(storeLeadTexts)) {
    compareLines('lead', video.copy.leadLines, store.copy.leadLines, diffs)
  } else {
    const allowed = (LEAD_WRAP_ALLOWLIST[lang] || []).some(
      (wrap) => JSON.stringify(wrap) === JSON.stringify(videoLeadTexts)
    )
    if (allowed) {
      log(
        `hero match: ${lang} lead uses the approved 2-line wrap (${JSON.stringify(videoLeadTexts)})`
      )
    } else {
      diffs.push(
        `lead wrap: video=${JSON.stringify(video.copy.leadLines)} store=${JSON.stringify(store.copy.leadLines)}`
      )
    }
  }

  if (video.items.length !== store.items.length) {
    diffs.push(
      `checklist item count: video=${video.items.length} store=${store.items.length}`
    )
  }
  for (let i = 0; i < Math.min(video.items.length, store.items.length); i++) {
    const v = video.items[i]
    const s = store.items[i]
    if (v.text !== s.text) {
      diffs.push(
        `checklist[${i}] text: video=${JSON.stringify(v.text)} store=${JSON.stringify(s.text)}`
      )
    }
    if (!v.tick.present || !v.tick.directChild || !v.tick.svgPresent) {
      diffs.push(
        `checklist[${i}] is missing the check icon (tick=${v.tick.present}, directChild=${v.tick.directChild}, svg=${v.tick.svgPresent})`
      )
    } else {
      compareObjects(`checklist[${i}].tick`, v.tick.style, s.tick.style, diffs)
      compareObjects(
        `checklist[${i}].tickSvg`,
        v.tick.svgStyle,
        s.tick.svgStyle,
        diffs
      )
    }
    if (Math.abs(v.height - s.height) > 0.5) {
      diffs.push(
        `checklist[${i}] height: video=${v.height}px store=${s.height}px`
      )
    }
    if (v.kbds.length !== s.kbds.length) {
      diffs.push(
        `checklist[${i}] keycap count: video=${v.kbds.length} store=${s.kbds.length}`
      )
    }
    for (let k = 0; k < Math.min(v.kbds.length, s.kbds.length); k++) {
      if (v.kbds[k].text !== s.kbds[k].text) {
        diffs.push(
          `checklist[${i}].kbd[${k}] text: video=${JSON.stringify(v.kbds[k].text)} store=${JSON.stringify(s.kbds[k].text)}`
        )
      }
      compareObjects(
        `checklist[${i}].kbd[${k}]`,
        v.kbds[k].style,
        s.kbds[k].style,
        diffs
      )
    }
  }

  for (const key of Object.keys(STYLE_PROPS)) {
    if (
      ['brand', 'brandIcon', 'eyebrow', 'h1', 'lead', 'checklist'].includes(key)
    ) {
      compareObjects(
        `style.${key}`,
        video.styles[key],
        store.styles[key],
        diffs
      )
    }
  }
  if (video.items.length && store.items.length) {
    compareObjects(
      'style.checklistItem',
      video.items[0].style,
      store.items[0].style,
      diffs
    )
  }

  if (diffs.length) {
    const shown = diffs.slice(0, 20)
    const more =
      diffs.length > shown.length
        ? `\n  … and ${diffs.length - shown.length} more`
        : ''
    throw new Error(
      `ASSERTION FAILED: Landing hero drifts from the Chrome Web Store hero screenshot (${lang}).\n` +
        `  Sync locales/${lang}.json and assets/stage.css with slide 1 of scripts/compose-store-screenshots.mjs:\n  - ${shown.join('\n  - ')}${more}`
    )
  }
  return {
    verified: [
      'brand',
      'eyebrow',
      'h1',
      'lead',
      'checklist',
      'ticks',
      'keycaps'
    ]
  }
}
