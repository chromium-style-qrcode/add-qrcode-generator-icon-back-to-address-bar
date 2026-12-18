#!/usr/bin/env node
// Records a localized, narrated, subtitled product demo of the real built
// extension (popup + options page) inside a staged Chrome-like browser frame.
//
// Pipeline:
//   1. Edge neural TTS (`uvx edge-tts`, no API key) renders one clip per
//      narration cue; leading/trailing silence is trimmed and duration measured
//      up front. macOS `say` remains available as an offline fallback (--tts say).
//   2. Playwright drives the real extension and records the screencast; each
//      narration cue is held for its voice duration and shows a burned-in subtitle.
//   3. Subtitles are exported as SRT/VTT; an original synthesized music bed is
//      mixed with the voiceover (ducked), then muxed into an H.264/AAC MP4.
//
// Usage (from the repo root, after `pnpm build`):
//   node .agents/skills/extension-demo-video/scripts/record-demo.mjs \
//     --lang zh-CN --out-dir /path/to/output
//   node .agents/skills/extension-demo-video/scripts/record-demo.mjs --lang en --dry
//
// Flags:
//   --lang <code>      locale id: en | zh-CN (matches locales/<code>.json)
//   --out-dir <dir>    output directory (default: <repo>/promo/demo-video)
//   --name <basename>  output basename (default: qr-code-generator-2.0-demo-<lang>)
//   --tts <engine>     edge (default, neural) | say (offline macOS fallback)
//   --voice <name>     override the voice (e.g. zh-CN-XiaoxiaoNeural / Tingting)
//   --rate <value>     override the rate (Edge: +4% / -5%; say: 212 wpm)
//   --pitch <value>    Edge pitch, default +0Hz
//   --dry              fast interaction/layout check, no recording or audio
//   --no-audio         record video + subtitles only (no TTS/music)
//   --no-music         voiceover only, skip the synthesized music bed

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { assertHeroMatchesStoreScreenshot } from './hero-match.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SKILL_DIR = path.resolve(HERE, '..')
const ROOT = process.env.REPO_ROOT || path.resolve(SKILL_DIR, '../../..')
const require = createRequire(path.join(ROOT, 'package.json'))
const { chromium } = require('@playwright/test')
const JSZip = require('jszip')

const rawArgs = process.argv.slice(2)
const hasFlag = (name) => rawArgs.includes(`--${name}`)
const getOpt = (name, fallback) => {
  const index = rawArgs.indexOf(`--${name}`)
  return index >= 0 && rawArgs[index + 1] ? rawArgs[index + 1] : fallback
}

const DRY = hasFlag('dry')
const NO_AUDIO = hasFlag('no-audio')
const NO_MUSIC = hasFlag('no-music')
const LANG = getOpt('lang', 'en')
const LOCALE_PATH = path.join(SKILL_DIR, 'locales', `${LANG}.json`)
if (!fs.existsSync(LOCALE_PATH)) {
  throw new Error(
    `Unknown locale "${LANG}": missing ${LOCALE_PATH}. Add locales/${LANG}.json first.`
  )
}
const copy = JSON.parse(fs.readFileSync(LOCALE_PATH, 'utf8'))

const normalizeEdgeRate = (value, fallback = '+0%') => {
  const raw = String(value ?? fallback).trim()
  if (/^[+-]?\d+(\.\d+)?%$/.test(raw)) {
    return raw.startsWith('+') || raw.startsWith('-') ? raw : `+${raw}`
  }
  if (/^[+-]?\d+(\.\d+)?$/.test(raw)) {
    const num = Number(raw)
    return `${num >= 0 ? '+' : ''}${num}%`
  }
  return fallback
}
const TTS_PROVIDER = getOpt('tts', copy.voice?.provider || 'edge').toLowerCase()
if (!['edge', 'say'].includes(TTS_PROVIDER)) {
  throw new Error(`Unknown --tts engine "${TTS_PROVIDER}": use "edge" or "say".`)
}
const EDGE_VOICE = getOpt('voice', copy.voice?.name || 'en-US-AvaNeural')
const EDGE_RATE = normalizeEdgeRate(getOpt('rate', copy.voice?.rate), '+0%')
const EDGE_PITCH = getOpt('pitch', copy.voice?.pitch || '+0Hz')
const SAY_VOICE = getOpt(
  'voice',
  copy.voice?.say?.name || copy.voice?.name || 'Samantha'
)
const SAY_RATE = Number(
  getOpt('rate', copy.voice?.say?.rate || copy.voice?.rate || 190)
)
const OUT_DIR = path.resolve(
  getOpt('out-dir', path.join(ROOT, 'promo', 'demo-video'))
)
const NAME = getOpt(
  'name',
  `qr-code-generator-2.0-demo-${LANG.toLowerCase()}`
)

fs.mkdirSync(OUT_DIR, { recursive: true })
const OUT_WEBM = path.join(OUT_DIR, `${NAME}.webm`)
const OUT_MP4 = path.join(OUT_DIR, `${NAME}.mp4`)
const OUT_POSTER = path.join(OUT_DIR, `${NAME}-poster.png`)
const OUT_SRT = path.join(OUT_DIR, `${NAME}.srt`)
const OUT_VTT = path.join(OUT_DIR, `${NAME}.vtt`)

const SRC_EXT = path.join(ROOT, '.output/chrome-mv3')
const HERO_URL = 'https://add-qr-code-generator-icon-back-to-address-bar.dev/'
const TYPED_URL = 'https://example.com/hello-world'
const DECODE_URL = 'https://example.com/decode-me'
const PRO_LICENSE = {
  plan: 'pro',
  key: 'DEMO-VIDEO',
  activatedAt: 1,
  validatedAt: 1,
  error: null
}
const DEFAULT_STYLE = {
  showLogo: true,
  customLogo: null,
  moduleStyle: 'circles',
  locatorStyle: 'rounded',
  foregroundColor: '#000000',
  backgroundColor: '#FFFFFF'
}
const PLAIN_STYLE = {
  showLogo: false,
  customLogo: null,
  moduleStyle: 'squares',
  locatorStyle: 'square',
  foregroundColor: '#000000',
  backgroundColor: '#ffffff'
}

const NARRATION_IDS = [
  'intro',
  'hero',
  'live',
  'styleIntro',
  'styleControls',
  'styleLogo',
  'exportIntro',
  'exportPng',
  'exportSvg',
  'proIntro',
  'batch',
  'history',
  'vcard',
  'event',
  'decode',
  'decodeBack',
  'outro1',
  'outro2'
]
for (const key of NARRATION_IDS) {
  if (!copy.narration?.[key]) {
    throw new Error(`Locale ${LANG} is missing narration["${key}"]`)
  }
}
for (const key of [
  'intro',
  'style',
  'export',
  'pro'
]) {
  if (!copy.chapters?.[key]) {
    throw new Error(`Locale ${LANG} is missing chapters["${key}"]`)
  }
}

const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-demo-'))
const AUDIO_DIR = path.join(WORK, 'audio')

const assert = (condition, message) => {
  if (!condition) throw new Error(`ASSERTION FAILED: ${message}`)
}
const log = (...args) => console.log(...args)
const fmt = (template, vars) =>
  template.replace(/\{(\w+)\}/g, (match, key) =>
    key in vars ? String(vars[key]) : match
  )

const pngSize = (filePath) => {
  const buf = fs.readFileSync(filePath)
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

const prepareExtension = () => {
  if (!fs.existsSync(SRC_EXT)) {
    throw new Error(
      `Built extension not found at ${SRC_EXT}. Run "pnpm build" first.`
    )
  }
  const ext = path.join(WORK, 'ext')
  fs.cpSync(SRC_EXT, ext, { recursive: true })
  const localesDir = path.join(ext, '_locales')
  const targetLocale = copy.extensionLocale
  assert(targetLocale, 'Locale JSON must define extensionLocale')
  assert(
    fs.existsSync(path.join(localesDir, targetLocale)),
    `Built extension has no _locales/${targetLocale} folder`
  )
  const localeMessages = JSON.parse(
    fs.readFileSync(
      path.join(localesDir, targetLocale, 'messages.json'),
      'utf8'
    )
  )
  const expectedFirstTab = localeMessages.tab_link_text?.message
  assert(
    expectedFirstTab,
    `_locales/${targetLocale}/messages.json has no tab_link_text`
  )
  // Keep only the target locale and make it the default so chrome.i18n uses it
  // deterministically regardless of the host machine's UI language.
  for (const name of fs.readdirSync(localesDir)) {
    if (name !== targetLocale) {
      fs.rmSync(path.join(localesDir, name), { recursive: true, force: true })
    }
  }
  const manifestPath = path.join(ext, 'manifest.json')
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  manifest.default_locale = targetLocale
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2))

  const stageFiles = [
    ['assets/stage.html', 'demo-stage.html'],
    ['assets/stage.css', 'demo-stage.css'],
    ['assets/stage.js', 'demo-stage.js']
  ]
  for (const [src, dest] of stageFiles) {
    const srcPath = path.join(SKILL_DIR, src)
    if (!fs.existsSync(srcPath)) {
      throw new Error(`Missing stage asset: ${srcPath}`)
    }
    fs.copyFileSync(srcPath, path.join(ext, dest))
  }
  fs.copyFileSync(LOCALE_PATH, path.join(ext, 'demo-locale.json'))
  return { ext, expectedFirstTab }
}

const makeLogo = async (context) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1a73e8"/>
      <stop offset="1" stop-color="#34a853"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" rx="56" fill="url(#g)"/>
  <path fill-rule="evenodd" d="M72 188 L116 68 H140 L184 188 H158 L147 159 H108 L97 188 Z M115 138 H140 L127.5 102 Z" fill="#ffffff"/>
</svg>`
  const page = await context.newPage()
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${svg}</body></html>`
  )
  const logoPath = path.join(WORK, 'acme-logo.png')
  await page.locator('svg').screenshot({ path: logoPath, omitBackground: true })
  await page.close()
  const { width, height } = pngSize(logoPath)
  assert(width === 256 && height === 256, 'Logo should be 256x256')
  return logoPath
}

const commandExists = (command) =>
  spawnSync('which', [command], { encoding: 'utf8' }).status === 0

const resolveEdgeCommand = () => {
  if (commandExists('edge-tts')) return { command: 'edge-tts', prefix: [] }
  if (commandExists('uvx')) return { command: 'uvx', prefix: ['--quiet', 'edge-tts'] }
  if (commandExists('pipx')) return { command: 'pipx', prefix: ['run', 'edge-tts'] }
  throw new Error(
    'Edge neural TTS needs the `edge-tts` CLI. Install it once with ' +
      '`uv tool install edge-tts` (or `pipx install edge-tts` / `pip install edge-tts`), ' +
      'or pass `--tts say` to use offline macOS `say` instead.'
  )
}

const sleepSync = (ms) => {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

const probeDuration = (file) =>
  Number(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration',
        '-of',
        'default=nw=1:nk=1',
        file
      ],
      { encoding: 'utf8' }
    ).trim()
  )

const tts = {}
const prepareVoice = () => {
  if (DRY || NO_AUDIO) return
  fs.mkdirSync(AUDIO_DIR, { recursive: true })

  if (TTS_PROVIDER === 'edge') {
    const { command, prefix } = resolveEdgeCommand()
    log(
      `voiceover engine: edge neural TTS (${EDGE_VOICE}, rate ${EDGE_RATE}, pitch ${EDGE_PITCH})`
    )
    for (const id of NARRATION_IDS) {
      const entry = copy.narration[id]
      const ttsText =
        typeof entry === 'string' ? entry : entry.tts || entry.text
      const mp3 = path.join(AUDIO_DIR, `${id}.mp3`)
      const wav = path.join(AUDIO_DIR, `${id}.wav`)
      let ok = false
      let lastErr = ''
      for (let attempt = 1; attempt <= 4; attempt++) {
        fs.rmSync(mp3, { force: true })
        const res = spawnSync(
          command,
          [
            ...prefix,
            '--voice',
            EDGE_VOICE,
            `--rate=${EDGE_RATE}`,
            `--pitch=${EDGE_PITCH}`,
            '--text',
            ttsText,
            '--write-media',
            mp3
          ],
          { encoding: 'utf8', timeout: 45000 }
        )
        if (
          res.status === 0 &&
          fs.existsSync(mp3) &&
          fs.statSync(mp3).size > 1000
        ) {
          ok = true
          break
        }
        lastErr = `${res.stderr || ''} ${res.stdout || ''}`.trim()
        if (attempt < 4) sleepSync(700 * attempt)
      }
      assert(
        ok,
        `edge-tts failed for "${id}" after 4 attempts: ${lastErr || 'unknown error'}`
      )
      // Trim Edge's ~0.2 s leading / ~0.4 s trailing silence so subtitles and
      // voice start on the same frame and pacing reflects real speech length.
      execFileSync('ffmpeg', [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-i',
        mp3,
        '-af',
        'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,aresample=44100',
        '-ac',
        '1',
        '-c:a',
        'pcm_s16le',
        wav
      ])
      const dur = probeDuration(wav)
      assert(
        Number.isFinite(dur) && dur > 0.3,
        `TTS produced an unexpected duration for "${id}": ${dur}`
      )
      tts[id] = { wav, durMs: Math.round(dur * 1000), text: ttsText }
    }
  } else {
    log(`voiceover engine: macOS say (${SAY_VOICE}, rate ${SAY_RATE})`)
    let voicesOut = ''
    try {
      voicesOut = execFileSync('say', ['-v', '?'], { encoding: 'utf8' })
    } catch {
      throw new Error(
        'macOS `say` is required for --tts say. Use --no-audio to skip narration.'
      )
    }
    const escaped = SAY_VOICE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const voiceRe = new RegExp(`^${escaped}(\\s|$)`, 'mi')
    if (!voiceRe.test(voicesOut)) {
      throw new Error(
        `Voice "${SAY_VOICE}" was not found. Run \`say -v '?'\` and pass --voice <name>.`
      )
    }
    for (const id of NARRATION_IDS) {
      const entry = copy.narration[id]
      const ttsText =
        typeof entry === 'string' ? entry : entry.tts || entry.text
      const aiff = path.join(AUDIO_DIR, `${id}.aiff`)
      const wav = path.join(AUDIO_DIR, `${id}.wav`)
      execFileSync('say', [
        '-v',
        SAY_VOICE,
        '-r',
        String(SAY_RATE),
        '-o',
        aiff,
        ttsText
      ])
      execFileSync('ffmpeg', [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-i',
        aiff,
        '-ar',
        '44100',
        '-ac',
        '1',
        '-c:a',
        'pcm_s16le',
        wav
      ])
      const dur = probeDuration(wav)
      assert(
        Number.isFinite(dur) && dur > 0.3,
        `TTS produced an unexpected duration for "${id}": ${dur}`
      )
      tts[id] = { wav, durMs: Math.round(dur * 1000), text: ttsText }
    }
  }
  log(
    'voiceover:',
    NARRATION_IDS.map((id) => `${id}=${(tts[id].durMs / 1000).toFixed(1)}s`).join(
      ' '
    )
  )
}

const main = async () => {
  if (!DRY) {
    for (const file of [
      OUT_WEBM,
      OUT_MP4,
      OUT_POSTER,
      OUT_SRT,
      OUT_VTT
    ]) {
      fs.rmSync(file, { force: true })
    }
  }
  prepareVoice()
  const { ext, expectedFirstTab } = prepareExtension()
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    locale: copy.playwrightLocale || 'en-US',
    colorScheme: 'light',
    acceptDownloads: true,
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    args: [
      `--disable-extensions-except=${ext}`,
      `--load-extension=${ext}`,
      '--hide-scrollbars',
      '--force-color-profile=srgb'
    ]
  })

  let stage
  try {
    let [serviceWorker] = context.serviceWorkers()
    if (!serviceWorker) {
      serviceWorker = await context.waitForEvent('serviceworker', {
        timeout: 15000
      })
    }
    const extensionId = serviceWorker.url().split('/')[2]
    const baseUrl = `chrome-extension://${extensionId}`
    log('extension id:', extensionId, '| locale:', LANG, '| ext locale:', copy.extensionLocale)

    const logoSamplePath = await makeLogo(context)

    // --- Seed storage + generate a plain QR image for the Decode chapter ---
    const helper = await context.newPage()
    await helper.goto(`${baseUrl}/configuration.html`)
    await helper.locator('select').first().waitFor({ state: 'attached' })
    await helper.evaluate(
      async ({ license, style }) => {
        await chrome.storage.sync.set({ license, ...style })
        await chrome.storage.local.remove('history')
      },
      { license: PRO_LICENSE, style: PLAIN_STYLE }
    )

    const sourcePage = await context.newPage()
    await sourcePage.goto(`${baseUrl}/popup.html`)
    const sourceInput = sourcePage.locator('input.chromium-input').first()
    await sourceInput.waitFor({ state: 'visible' })
    await sourcePage.waitForTimeout(700)
    await sourceInput.fill('')
    await sourcePage.waitForFunction(() => {
      const c = document.querySelector('canvas')
      return !!c && c.width === 240 && !document.querySelector('.animate-spin')
    })
    await sourceInput.fill(DECODE_URL)
    await sourcePage.waitForFunction(
      () => {
        const c = document.querySelector('canvas')
        return !!c && c.width > 240 && !document.querySelector('.animate-spin')
      },
      undefined,
      { timeout: 15000 }
    )
    await sourcePage.waitForTimeout(350)
    const [decodeDownload] = await Promise.all([
      sourcePage.waitForEvent('download'),
      sourcePage
        .locator(
          '.chromium-button-container .relative > button:not([aria-haspopup])'
        )
        .click()
    ])
    const decodeSourcePath = path.join(WORK, 'decode-source.png')
    await decodeDownload.saveAs(decodeSourcePath)
    const decodeSourceSize = pngSize(decodeSourcePath)
    log('decode source png:', decodeDownload.suggestedFilename(), decodeSourceSize)
    assert(
      decodeSourceSize.width === decodeSourceSize.height &&
        decodeSourceSize.width > 240,
      'Decode source PNG should be square'
    )
    await sourcePage.close()

    await helper.evaluate(
      async ({ license, style }) => {
        await chrome.storage.sync.set({ license, ...style })
        await chrome.storage.local.remove('history')
      },
      { license: PRO_LICENSE, style: DEFAULT_STYLE }
    )
    await helper.close()

    // --- Open the demo stage ---
    stage = await context.newPage()
    await stage.goto(`${baseUrl}/demo-stage.html`)
    const loadedCopy = await stage.evaluate(() => window.demo.ready)
    assert(
      loadedCopy && loadedCopy.lang === copy.lang,
      `Stage loaded unexpected locale: ${loadedCopy?.lang}`
    )
    await stage.evaluate(() => document.fonts.ready)

    const waitForFrame = async (part) => {
      for (let i = 0; i < 200; i++) {
        const found = stage.frames().find((f) => f.url().includes(part))
        if (found) return found
        await stage.waitForTimeout(50)
      }
      throw new Error(`Frame not found: ${part}`)
    }
    const popupFrame = await waitForFrame('popup.html')
    const optionsFrame = await waitForFrame('configuration.html')
    const popup = stage.frameLocator('#popup-frame')
    const options = stage.frameLocator('#options-frame')
    const popupInput = popup.locator('input.chromium-input').first()
    await popupInput.waitFor({ state: 'visible' })
    await options.locator('select').first().waitFor({ state: 'attached' })

    // Defensive check: the real extension UI must render in the requested
    // language even on a host with a different OS language.
    const firstTabText = await popupFrame.evaluate(() => {
      const tab = document.querySelector('div.flex.gap-1.border-b > button')
      return tab ? tab.textContent.trim() : ''
    })
    assert(
      firstTabText === expectedFirstTab,
      `Extension UI language mismatch: popup shows "${firstTabText}", expected "${expectedFirstTab}" for _locales/${copy.extensionLocale}`
    )

    // Reveal the popup briefly to prepare a deterministic initial state.
    await stage.evaluate(() => window.demo.openPopup())
    await stage.waitForTimeout(800)
    // The popup auto-fills the active tab (the stage page) when it loads.
    // Let that settle, then reset history so the demo starts from a clean slate.
    await popupFrame
      .waitForFunction(
        () => {
          const c = document.querySelector('canvas')
          return !!c && c.width > 240 && !document.querySelector('.animate-spin')
        },
        undefined,
        { timeout: 8000 }
      )
      .catch(() => {})
    await stage.waitForTimeout(300)
    await stage.evaluate(() => chrome.storage.local.remove('history'))
    await popupInput.fill('')
    await popupFrame.waitForFunction(() => {
      const c = document.querySelector('canvas')
      return !!c && c.width === 240 && !document.querySelector('.animate-spin')
    })
    await popupInput.fill(HERO_URL)
    await popupFrame.waitForFunction(
      () => {
        const c = document.querySelector('canvas')
        return !!c && c.width > 240 && !document.querySelector('.animate-spin')
      },
      undefined,
      { timeout: 15000 }
    )
    await stage.waitForTimeout(600)
    await popupInput.blur()

    const readHistory = () =>
      stage.evaluate(async () => {
        const { history } = await chrome.storage.local.get('history')
        return Array.isArray(history)
          ? history.map((item) => item.text)
          : []
      })

    const heroCanvas = await popup
      .locator('canvas')
      .evaluate((c) => ({ width: c.width, height: c.height }))
    log('hero canvas:', heroCanvas)
    const historyAfterSetup = await readHistory()
    assert(
      historyAfterSetup.length === 1 && historyAfterSetup[0] === HERO_URL,
      `Hero URL should be the only history entry after setup: ${JSON.stringify(historyAfterSetup)}`
    )
    // Seed a few older entries so the History chapter shows realistic content.
    await stage.evaluate(async (heroUrl) => {
      const now = Date.now()
      const items = [
        { text: heroUrl, ts: now - 60 * 1000 },
        {
          text: 'https://github.com/chromium-style-qrcode/add-qrcode-generator-icon-back-to-address-bar',
          ts: now - 4 * 60 * 1000
        },
        { text: 'https://example.com/pricing', ts: now - 9 * 60 * 1000 },
        {
          text: 'https://example.com/docs/getting-started',
          ts: now - 15 * 60 * 1000
        },
        { text: 'alex@example.com', ts: now - 22 * 60 * 1000 },
        {
          text: 'Product Launch — 2026-12-18 10:00',
          ts: now - 30 * 60 * 1000
        }
      ]
      await chrome.storage.local.set({ history: items })
    }, HERO_URL)

    // Wait for the hidden options page and popup to finish loading the Pro plan.
    await popupFrame.waitForFunction(
      () =>
        Array.from(document.querySelectorAll('button')).some(
          (b) => b.textContent.trim() === 'SVG'
        ),
      undefined,
      { timeout: 8000 }
    )
    await optionsFrame.waitForFunction(
      () =>
        document.querySelectorAll('select').length >= 2 &&
        !document.querySelector('input[placeholder^="QR-"]'),
      undefined,
      { timeout: 8000 }
    )
    const defaultSelects = await optionsFrame.evaluate(() =>
      Array.from(document.querySelectorAll('select')).map((s) => s.value)
    )
    assert(
      defaultSelects[0] === 'circles' && defaultSelects[1] === 'rounded',
      `Unexpected default options: ${JSON.stringify(defaultSelects)}`
    )

    const landingLayout = await stage.evaluate(() => {
      const box = (selector) => {
        const r = document.querySelector(selector).getBoundingClientRect()
        return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }
      }
      return { hero: box('.page-hero'), compare: box('.page-compare') }
    })
    assert(
      landingLayout.compare.top >= landingLayout.hero.bottom + 8,
      `Landing compare card overlaps hero copy: ${JSON.stringify(landingLayout)}`
    )
    assert(
      landingLayout.compare.bottom <= 656,
      `Landing compare card would sit under the subtitle bar: ${JSON.stringify(landingLayout)}`
    )
    log('landing layout:', JSON.stringify(landingLayout))

    // Hard guard: the 0:00 landing frame must keep the same hero copy,
    // typography, line breaks, check icons and keycaps as the store hero.
    const heroMatch = await assertHeroMatchesStoreScreenshot({
      stage,
      context,
      lang: LANG,
      log
    })
    log(
      'hero match:',
      LANG,
      'matches store screenshot slide 1 —',
      heroMatch.verified.join(', ')
    )

    await stage.evaluate(() => {
      window.demo.closePopup()
      window.demo.setScene('browser')
      window.demo.subtitle('')
      window.demo.hideTooltip()
      window.demo.hideToast()
      window.demo.resetCursor()
    })
    await stage.waitForTimeout(700)

    const T = DRY ? 0.02 : 1
    const wait = (ms) => stage.waitForTimeout(Math.max(1, Math.round(ms * T)))

    let recStartMs = 0
    const recNow = () => Date.now() - recStartMs
    const cues = []

    const durationOf = (id) => {
      if (DRY) return 120
      if (tts[id]) return tts[id].durMs
      const entry = copy.narration[id]
      const text = typeof entry === 'string' ? entry : entry.text
      if (/^zh/i.test(copy.lang)) {
        return Math.max(900, text.replace(/\s/g, '').length * 230 + 300)
      }
      return Math.max(900, text.split(/\s+/).length * 380 + 300)
    }

    const waitFor = async (fn, label, timeout = 12000, interval = 80) => {
      const deadline = Date.now() + timeout
      while (Date.now() < deadline) {
        if (await fn()) return
        await stage.waitForTimeout(interval)
      }
      throw new Error(`Timed out waiting for ${label}`)
    }

    const overlap = (a, b) =>
      Boolean(a && b) &&
      !(
        a.right <= b.left + 0.5 ||
        b.right <= a.left + 0.5 ||
        a.bottom <= b.top + 0.5 ||
        b.bottom <= a.top + 0.5
      )

    const readBox = (selector) => {
      const el = document.querySelector(selector)
      if (!el) return null
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden') return null
      const r = el.getBoundingClientRect()
      return {
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
        visible: el.classList.contains('visible')
      }
    }

    const assertSubtitleFits = async (label) => {
      const fit = await stage.evaluate(() => {
        const el = document.querySelector('#subtitle')
        const text = document.querySelector('#subtitle-text')
        const box = (selector) => {
          const node = document.querySelector(selector)
          if (!node) return null
          const r = node.getBoundingClientRect()
          return {
            left: r.left,
            right: r.right,
            top: r.top,
            bottom: r.bottom,
            visible: node.classList.contains('visible')
          }
        }
        const r = el.getBoundingClientRect()
        const style = getComputedStyle(text)
        const tagEl = document.querySelector('#subtitle-tag')
        const tagShown =
          Boolean(tagEl) && getComputedStyle(tagEl).display !== 'none'
        const tagStyle = tagEl ? getComputedStyle(tagEl) : null
        const tagRect = tagEl ? tagEl.getBoundingClientRect() : null
        const compareEl = document.querySelector('.page-compare')
        const compareRect = compareEl ? compareEl.getBoundingClientRect() : null
        return {
          visible: el.classList.contains('visible'),
          left: r.left,
          right: r.right,
          top: r.top,
          bottom: r.bottom,
          textScrollW: text.scrollWidth,
          textClientW: text.clientWidth,
          textScrollH: text.scrollHeight,
          textContent: text.textContent,
          lineHeight: parseFloat(style.lineHeight) || 30,
          backgroundColor: getComputedStyle(el).backgroundColor,
          boxShadow: getComputedStyle(el).boxShadow,
          tag: tagShown
            ? {
                text: tagEl.textContent,
                scrollW: tagEl.scrollWidth,
                clientW: tagEl.clientWidth,
                left: tagRect.left,
                right: tagRect.right,
                top: tagRect.top,
                bottom: tagRect.bottom
              }
            : null,
          // There must be exactly one bottom text overlay: the subtitle bar.
          // A second caption pill used to repeat the same sentence.
          legacyCaption: (() => {
            const node = document.querySelector('#caption')
            if (!node) return null
            return {
              text: node.textContent,
              visible:
                node.classList.contains('visible') &&
                getComputedStyle(node).display !== 'none'
            }
          })(),
          compare:
            compareRect !== null
              ? {
                  left: compareRect.left,
                  right: compareRect.right,
                  top: compareRect.top,
                  bottom: compareRect.bottom
                }
              : null,
          toast: box('#toast'),
          chapter: box('.chapter-inner'),
          foot: box('.outro-foot'),
          outroLeft: box('.outro-left'),
          outroRight: box('.outro-right'),
          bodyClass: document.body.className
        }
      })
      assert(fit.visible, `Subtitle not visible (${label})`)
      assert(
        !fit.legacyCaption,
        `Duplicate caption overlay must not exist next to subtitles (${label}): ${JSON.stringify(fit.legacyCaption)}`
      )
      assert(
        fit.left >= 8 && fit.right <= 1272 && fit.top >= 0 && fit.bottom <= 800,
        `Subtitle outside stage (${label}): ${JSON.stringify(fit)}`
      )
      assert(
        fit.bottom <= 712,
        `Subtitle sits in the bottom player-control safe area (${label}): bottom=${fit.bottom}px`
      )
      const transparent =
        fit.backgroundColor === 'rgba(0, 0, 0, 0)' ||
        fit.backgroundColor === 'transparent'
      assert(
        transparent && fit.boxShadow === 'none',
        `Subtitle must be plain outlined text without a background box (${label}): bg=${fit.backgroundColor} shadow=${fit.boxShadow}`
      )
      assert(
        !/[。．.]$/.test(fit.textContent.trim()),
        `Subtitle displayed with a trailing period (${label}): "${fit.textContent}"`
      )
      assert(
        fit.textScrollW <= fit.textClientW + 1,
        `Subtitle text clipped horizontally (${label}): ${JSON.stringify(fit)}`
      )
      assert(
        fit.textScrollH <= fit.lineHeight * 2 + 2,
        `Subtitle exceeds two lines (${label}): ${fit.textScrollH}px > ${fit.lineHeight * 2}px`
      )
      if (fit.tag) {
        assert(
          fit.tag.text.trim().length > 0,
          `Subtitle tag is empty (${label})`
        )
        assert(
          fit.tag.scrollW <= fit.tag.clientW + 1 &&
            fit.tag.left >= fit.left &&
            fit.tag.right <= fit.right &&
            fit.tag.top >= fit.top &&
            fit.tag.bottom <= fit.bottom,
          `Subtitle tag clipped (${label}): ${JSON.stringify(fit.tag)}`
        )
      }
      if (
        /scene-browser/.test(fit.bodyClass) &&
        fit.compare &&
        fit.compare.bottom > 0
      ) {
        assert(
          !overlap(fit, fit.compare),
          `Subtitle overlaps landing page compare card (${label}): ${JSON.stringify({ sub: { left: fit.left, right: fit.right, top: fit.top, bottom: fit.bottom }, compare: fit.compare })}`
        )
      }
      assert(
        !(fit.toast?.visible && overlap(fit, fit.toast)),
        `Subtitle overlaps toast (${label}): ${JSON.stringify(fit)}`
      )
      assert(
        !(fit.chapter?.visible && overlap(fit, fit.chapter)),
        `Subtitle overlaps chapter card (${label}): ${JSON.stringify(fit)}`
      )
      if (/scene-outro/.test(fit.bodyClass)) {
        assert(
          !overlap(fit, fit.foot) &&
            !overlap(fit, fit.outroLeft) &&
            !overlap(fit, fit.outroRight),
          `Subtitle overlaps outro content (${label}): ${JSON.stringify(fit)}`
        )
      }
    }

    const assertToastFits = async (label) => {
      const fit = await stage.evaluate(() => {
        const toast = document.querySelector('#toast')
        const title = document.querySelector('#toast-title')
        const r = toast.getBoundingClientRect()
        const sub = document.querySelector('#subtitle')
        return {
          visible: toast.classList.contains('visible'),
          left: r.left,
          right: r.right,
          top: r.top,
          bottom: r.bottom,
          titleScroll: title.scrollWidth,
          titleClient: title.clientWidth,
          subVisible: sub.classList.contains('visible')
        }
      })
      assert(fit.visible, `Toast not visible (${label})`)
      assert(
        fit.left >= 0 && fit.right <= 1280 && fit.top >= 0 && fit.bottom <= 800,
        `Toast outside stage (${label}): ${JSON.stringify(fit)}`
      )
      assert(
        fit.titleScroll <= fit.titleClient + 1,
        `Toast title truncated (${label}): ${JSON.stringify(fit)}`
      )
      assert(
        !fit.subVisible,
        `Toast shown while a narration subtitle is still visible (${label})`
      )
    }

    const assertChapterFits = async (label) => {
      const box = await stage.evaluate(() => {
        const el = document.querySelector('.chapter-inner')
        const r = el.getBoundingClientRect()
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }
      })
      assert(
        box.left >= 0 &&
          box.right <= 1280 &&
          box.top >= 0 &&
          box.bottom <= 800,
        `Chapter overlay overflow (${label}): ${JSON.stringify(box)}`
      )
    }

    const boxOf = async (locator) => {
      await locator.waitFor({ state: 'visible' })
      const box = await locator.boundingBox()
      if (!box) throw new Error('Element has no bounding box')
      return box
    }

    const pointAt = async (locator, travel = 330) => {
      const box = await boxOf(locator)
      await stage.evaluate(
        ({ x, y, w, h }) => window.demo.pointTo(x, y, w, h),
        {
          x: box.x + box.width / 2,
          y: box.y + box.height / 2,
          w: box.width,
          h: box.height
        }
      )
      await wait(travel)
      return box
    }

    const clickLoc = async (locator, { after = 140, travel = 330 } = {}) => {
      await pointAt(locator, travel)
      await stage.evaluate(() => window.demo.clickFx())
      await wait(70)
      await locator.click()
      await wait(after)
      await stage.evaluate(() => window.demo.clearFocus())
    }

    const clickForDownload = async (locator, { travel = 330 } = {}) => {
      await pointAt(locator, travel)
      await stage.evaluate(() => window.demo.clickFx())
      await wait(70)
      const downloadPromise = stage.waitForEvent('download', { timeout: 15000 })
      await locator.click()
      const download = await downloadPromise
      await wait(100)
      await stage.evaluate(() => window.demo.clearFocus())
      return download
    }

    const selectLoc = async (
      locator,
      value,
      { after = 220, travel = 330 } = {}
    ) => {
      await pointAt(locator, travel)
      await stage.evaluate(() => window.demo.clickFx())
      await wait(70)
      await locator.selectOption(value)
      await wait(after)
      await stage.evaluate(() => window.demo.clearFocus())
    }

    const setColorInput = async (locator, value) => {
      await pointAt(locator)
      await stage.evaluate(() => window.demo.clickFx())
      await wait(70)
      await locator.evaluate((el, color) => {
        const setter = Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          'value'
        )?.set
        setter?.call(el, color)
        el.dispatchEvent(new Event('input', { bubbles: true }))
        el.dispatchEvent(new Event('change', { bubbles: true }))
      }, value)
      await wait(240)
      await stage.evaluate(() => window.demo.clearFocus())
    }

    // Subtitles drop the sentence-final period (「。」/「.」); the TTS text keeps
    // its own punctuation for natural intonation.
    const stripTrailingPeriod = (value) =>
      value.replace(/[。．.]+\s*$/u, '').trim()

    const narrate = async (id, action, { gap = 140 } = {}) => {
      const entry = copy.narration[id]
      assert(entry, `Missing narration copy: ${id}`)
      const rawText = typeof entry === 'string' ? entry : entry.text
      const text = stripTrailingPeriod(rawText)
      assert(
        text.length > 0 && !/[。．.]$/.test(text),
        `Subtitle for "${id}" must be non-empty and end without a period: "${text}"`
      )
      const tag = typeof entry === 'string' ? '' : entry.tag || ''
      const tone = typeof entry === 'string' ? '' : entry.tone || ''
      const startMs = recNow()
      // One bottom overlay only: the narration subtitle, optionally prefixed
      // with a small Free/Pro tag chip.
      await stage.evaluate(
        (payload) =>
          window.demo.subtitle(payload.value, payload.tag, payload.tone),
        { value: text, tag, tone }
      )
      // Let the 180ms fade/slide-in finish before measuring the subtitle box.
      await stage.waitForTimeout(DRY ? 280 : 220)
      await assertSubtitleFits(id)
      if (action) await action()
      const dur = durationOf(id)
      const targetEnd = startMs + (DRY ? 0 : dur + gap)
      const now = recNow()
      if (targetEnd > now) await stage.waitForTimeout(targetEnd - now)
      const endMs = recNow()
      await stage.evaluate(() => window.demo.hideSubtitle())
      const cue = { id, text, tag, startMs, endMs }
      if (tts[id]) cue.audio = tts[id].wav
      cues.push(cue)
      log(
        `cue ${id}: ${((endMs - startMs) / 1000).toFixed(1)}s` +
          (tts[id] ? ` (voice ${(tts[id].durMs / 1000).toFixed(1)}s)` : '')
      )
      return cue
    }

    const chapterWithNarration = async (chapterKey, cueId) => {
      const ch = copy.chapters[chapterKey]
      assert(ch, `Missing chapter copy: ${chapterKey}`)
      await stage.evaluate(() => {
        window.demo.hideSubtitle()
        window.demo.hideToast()
        window.demo.clearFocus()
        window.demo.hideCursor()
      })
      const dur = durationOf(cueId)
      const fade = DRY ? 1 : 300
      const hold = DRY
        ? 1
        : Math.max(1050, Math.round(dur - fade + 90))
      const chapterPromise = stage.evaluate(
        (o) => window.demo.chapter(o),
        { kicker: ch.kicker, title: ch.title, desc: ch.desc, hold, fade }
      )
      const narrPromise = narrate(cueId, null, { gap: 60 })
      await assertChapterFits(ch.title)
      await Promise.all([chapterPromise, narrPromise])
    }

    const showToast = async (opts, hold, label) => {
      await stage.evaluate((o) => window.demo.toast(o), opts)
      await wait(150)
      await assertToastFits(label || opts.title)
      await wait(hold)
      await stage.evaluate(() => window.demo.hideToast())
      await wait(140)
    }

    let posterAt = 4
    let typedCanvas = null
    let recording = false
    if (!DRY) {
      await stage.screencast.start({
        path: OUT_WEBM,
        size: { width: 1280, height: 800 },
        fps: 30
      })
      recording = true
    }
    recStartMs = Date.now()

    try {
      await wait(180)

      // ---------------------------------------------------------------
      // Chapter 1 — Meet the 2.0 update
      // ---------------------------------------------------------------
      await chapterWithNarration('intro', 'intro')

      await stage.evaluate(() => window.demo.showCursor())
      await narrate(
        'hero',
        async () => {
          await wait(100)
          const extBox = await boxOf(stage.locator('#ext-btn'))
          await stage.evaluate(
            ({ x, y, w, h }) => window.demo.pointTo(x, y, w, h),
            {
              x: extBox.x + extBox.width / 2,
              y: extBox.y + extBox.height / 2,
              w: extBox.width,
              h: extBox.height
            }
          )
          await wait(340)
          await stage.evaluate(() => window.demo.showTooltip())
          await wait(360)
          await stage.evaluate(() => window.demo.clickFx())
          await wait(70)
          await stage.locator('#ext-btn').click()
          await wait(620)
          posterAt = Math.max(0.5, recNow() / 1000 + 0.35)
          await wait(320)
        },
        { gap: 140 }
      )

      await narrate(
        'live',
        async () => {
          await clickLoc(popupInput, { after: 110 })
          await popupInput.fill('')
          await popupFrame.waitForFunction(
            () => {
              const c = document.querySelector('canvas')
              return (
                !!c && c.width === 240 && !document.querySelector('.animate-spin')
              )
            },
            undefined,
            { timeout: 8000 }
          )
          await wait(240)
          await popupInput.pressSequentially(TYPED_URL, {
            delay:
              DRY && !process.env.DEMO_TYPE_DELAY
                ? 1
                : Number(process.env.DEMO_TYPE_DELAY || 26)
          })
          await wait(420)
          await popupFrame.waitForFunction(
            () => {
              const c = document.querySelector('canvas')
              return (
                !!c && c.width > 240 && !document.querySelector('.animate-spin')
              )
            },
            undefined,
            { timeout: 15000 }
          )
          await wait(220)
          typedCanvas = await popup
            .locator('canvas')
            .evaluate((c) => ({ width: c.width, height: c.height }))
          log('typed URL canvas:', typedCanvas)
          const historyAfterTyping = await readHistory()
          assert(
            historyAfterTyping.length === 7 &&
              historyAfterTyping[0] === TYPED_URL,
            `History should gain exactly one clean entry after typing: ${JSON.stringify(historyAfterTyping)}`
          )
          await stage.evaluate(() => window.demo.clearFocus())
          await wait(220)
        },
        { gap: 140 }
      )

      // ---------------------------------------------------------------
      // Chapter 2 — Style customization
      // ---------------------------------------------------------------
      await chapterWithNarration('style', 'styleIntro')

      const optionsSelects = options.locator('select')
      const colorInputs = options.locator('input[type="color"]')

      await narrate(
        'styleControls',
        async () => {
          await stage.evaluate(() => window.demo.setScene('options'))
          await wait(650)
          await wait(240)
          await selectLoc(optionsSelects.nth(0), 'squares', { after: 240 })
          await selectLoc(optionsSelects.nth(1), 'square', { after: 240 })
          await setColorInput(colorInputs.nth(0), '#1a73e8')
          await wait(200)
        },
        { gap: 140 }
      )

      await narrate(
        'styleLogo',
        async () => {
          await wait(240)
          const logoBox = options.locator('label[for="logo"]')
          await pointAt(logoBox)
          await stage.evaluate(() => window.demo.clickFx())
          await wait(70)
          await options.locator('#logo').setInputFiles(logoSamplePath)
          await options
            .locator('img[alt="logo-preview"]')
            .waitFor({ timeout: 8000 })
          await wait(420)
          await stage.evaluate(() => window.demo.clearFocus())

          await wait(240)
          // Exclude the Pro license row (`.mt-3.flex.items-center.gap-3`),
          // which also contains a single button ("Deactivate" on Pro).
          const saveButtons = options.locator(
            'div.flex.gap-3:not(.mt-3) > button'
          )
          assert(
            (await saveButtons.count()) === 2,
            `Expected Reset + Save buttons in settings, found ${await saveButtons.count()}`
          )
          const saveButton = saveButtons.last()
          await clickLoc(saveButton, { after: 120 })
          await waitFor(async () => {
            const cfg = await optionsFrame.evaluate(
              () =>
                new Promise((resolve) =>
                  chrome.storage.sync.get(
                    [
                      'moduleStyle',
                      'locatorStyle',
                      'foregroundColor',
                      'customLogo'
                    ],
                    resolve
                  )
                )
            )
            return (
              cfg.moduleStyle === 'squares' &&
              cfg.locatorStyle === 'square' &&
              cfg.foregroundColor === '#1a73e8' &&
              Boolean(cfg.customLogo)
            )
          }, 'saved style in chrome.storage.sync')
          await popupFrame.waitForFunction(
            () => {
              const c = document.querySelector('canvas')
              if (!c) return false
              const data = c
                .getContext('2d')
                .getImageData(0, 0, c.width, c.height).data
              for (let i = 0; i < data.length; i += 4) {
                if (
                  data[i + 2] > data[i] + 50 &&
                  data[i + 2] > 140 &&
                  data[i + 3] > 200
                ) {
                  return true
                }
              }
              return false
            },
            undefined,
            { timeout: 8000 }
          )
          await wait(420)
        },
        { gap: 140 }
      )

      // ---------------------------------------------------------------
      // Chapter 3 — High-resolution export
      // ---------------------------------------------------------------
      await chapterWithNarration('export', 'exportIntro')

      await stage.evaluate(() => {
        window.demo.setScene('browser')
        window.demo.openPopup()
      })
      await wait(650)

      let fourXDownload = null
      let png4x = null
      let png4xPath = null
      await narrate(
        'exportPng',
        async () => {
          await wait(240)
          const caret = popup.locator('button[aria-haspopup="menu"]')
          await clickLoc(caret, { after: 180 })
          await popup.locator('[role="menu"]').waitFor({ state: 'visible' })
          await wait(850)

          const menuItems = popup.getByRole('menuitemradio')
          const menuLabels = await menuItems.allInnerTexts()
          log(
            'download menu:',
            menuLabels.map((t) => t.replace(/\s+/g, ' ').trim())
          )
          assert(
            (await menuItems.count()) === 3,
            'Expected 3 PNG scales'
          )
          const fourXItem = menuItems.nth(2)
          assert(
            (await fourXItem.innerText()).includes('PNG 4×'),
            'Third menu item should be PNG 4×'
          )
          fourXDownload = await clickForDownload(fourXItem)
          png4xPath = path.join(WORK, 'export-4x.png')
          await fourXDownload.saveAs(png4xPath)
          png4x = pngSize(png4xPath)
          log('4x download:', fourXDownload.suggestedFilename(), png4x)
          assert(
            fourXDownload.suggestedFilename().endsWith('@4x.png'),
            `Unexpected 4x filename: ${fourXDownload.suggestedFilename()}`
          )
          assert(
            png4x.width === png4x.height && png4x.width > 1200,
            `Unexpected 4x PNG size: ${JSON.stringify(png4x)}`
          )
          assert(
            png4x.width === typedCanvas.width * 4 &&
              png4x.height === typedCanvas.height * 4,
            '4× PNG should be exactly 4× the 1× canvas dimensions'
          )
          await wait(260)
        },
        { gap: 140 }
      )
      await showToast(
        {
          title: fourXDownload.suggestedFilename(),
          sub: fmt(copy.toasts.pngSub, { w: png4x.width, h: png4x.height }),
          image:
            'data:image/png;base64,' +
            fs.readFileSync(png4xPath).toString('base64')
        },
        800,
        'toast-4x'
      )

      let svgInfo = null
      await narrate(
        'exportSvg',
        async () => {
          await wait(240)
          const svgButton = popup.getByRole('button', {
            name: 'SVG',
            exact: true
          })
          const svgDownload = await clickForDownload(svgButton)
          const svgPath = path.join(WORK, 'qrcode.svg')
          await svgDownload.saveAs(svgPath)
          const svgText = fs.readFileSync(svgPath, 'utf8')
          log(
            'SVG download:',
            svgDownload.suggestedFilename(),
            svgText.length,
            'bytes'
          )
          assert(
            svgDownload.suggestedFilename() === 'qrcode.svg',
            `Unexpected SVG filename: ${svgDownload.suggestedFilename()}`
          )
          assert(
            svgText.startsWith('<svg') && svgText.includes('</svg>'),
            'SVG export should be an SVG document'
          )
          assert(
            svgText.includes('<image'),
            'SVG export should embed the center logo'
          )
          svgInfo = {
            sizeKb: (fs.statSync(svgPath).size / 1024).toFixed(1)
          }
          await wait(220)
        },
        { gap: 140 }
      )
      await showToast(
        {
          title: 'qrcode.svg',
          sub: fmt(copy.toasts.svgSub, { kb: svgInfo.sizeKb }),
          badge: 'SVG'
        },
        750,
        'toast-svg'
      )

      // ---------------------------------------------------------------
      // Chapter 4 — Pro toolkit
      // ---------------------------------------------------------------
      await chapterWithNarration('pro', 'proIntro')

      const tabs = popup.locator('div.flex.gap-1.border-b > button')
      assert((await tabs.count()) === 4, 'Expected four popup tabs')

      // Batch export
      let zipInfo = null
      await narrate(
        'batch',
        async () => {
          await clickLoc(tabs.nth(1), { after: 220 })
          const textarea = popup.locator('textarea')
          await textarea.waitFor({ state: 'visible' })
          await wait(240)
          await clickLoc(textarea, { after: 100 })
          await textarea.fill(
            [
              'https://example.com/',
              'https://example.org/docs',
              'https://example.net/pricing',
              'Hello from QR Code Generator'
            ].join('\n')
          )
          await wait(420)
          await stage.evaluate(() => window.demo.clearFocus())
          const zipButton = popup.locator('textarea + div button')
          const zipDownload = await clickForDownload(zipButton)
          const zipPath = path.join(WORK, 'qrcodes.zip')
          await zipDownload.saveAs(zipPath)
          const zip = await JSZip.loadAsync(fs.readFileSync(zipPath))
          const zipNames = Object.keys(zip.files).sort()
          log('ZIP download:', zipDownload.suggestedFilename(), zipNames)
          assert(
            zipDownload.suggestedFilename() === 'qrcodes.zip',
            `Unexpected ZIP filename: ${zipDownload.suggestedFilename()}`
          )
          assert(
            zipNames.length === 4 &&
              zipNames[0] === 'qrcode_001.png' &&
              zipNames[3] === 'qrcode_004.png',
            `Unexpected ZIP contents: ${JSON.stringify(zipNames)}`
          )
          zipInfo = {
            sizeKb: (fs.statSync(zipPath).size / 1024).toFixed(1)
          }
          await wait(220)
        },
        { gap: 140 }
      )
      await showToast(
        {
          title: 'qrcodes.zip',
          sub: fmt(copy.toasts.zipSub, { kb: zipInfo.sizeKb }),
          badge: 'ZIP'
        },
        750,
        'toast-zip'
      )

      // History + search
      await narrate(
        'history',
        async () => {
          await clickLoc(tabs.nth(3), { after: 260 })
          await popup.locator('ul li button').first().waitFor({ state: 'visible' })
          await wait(240)
          const searchInput = popup.locator('input.chromium-input').first()
          await clickLoc(searchInput, { after: 100 })
          await searchInput.pressSequentially('example', {
            delay: DRY ? 1 : 50
          })
          await wait(420)
          const historyCount = await popup.locator('ul li button').count()
          const historyItems = await popup.locator('ul li button').allInnerTexts()
          log('history search results:', historyCount, historyItems)
          assert(historyCount > 0, 'History search should return results')
          assert(
            historyItems.every((t) => t.toLowerCase().includes('example')),
            `History search returned non-matching items: ${JSON.stringify(historyItems)}`
          )
          assert(
            historyCount === 4,
            `Expected 4 "example" entries in history, got ${historyCount}`
          )
          await stage.evaluate(() => window.demo.clearFocus())
          await wait(300)
        },
        { gap: 140 }
      )

      // Contact (vCard)
      await narrate(
        'vcard',
        async () => {
          await clickLoc(tabs.nth(0), { after: 200 })
          const contentType = popup.locator('select').first()
          await contentType.waitFor({ state: 'visible' })
          await selectLoc(contentType, 'vcard', { after: 200 })
          const inputs = popup.locator('div.flex.flex-col.gap-2 > input')
          await inputs.first().waitFor({ state: 'visible' })
          await wait(240)
          await clickLoc(inputs.nth(0), { after: 80 })
          const values = [
            [0, 'Alex'],
            [1, 'Chen'],
            [2, '+1 555 0100'],
            [3, 'alex@example.com'],
            [4, 'Acme Studio']
          ]
          for (const [index, value] of values) {
            await inputs.nth(index).fill(value)
            await wait(50)
          }
          await wait(440)
          await popupFrame.waitForFunction(
            () => {
              const c = document.querySelector('canvas')
              return (
                !!c && c.width > 240 && !document.querySelector('.animate-spin')
              )
            },
            undefined,
            { timeout: 15000 }
          )
          await waitFor(async () => {
            const h = await readHistory()
            return (
              h[0]?.includes('BEGIN:VCARD') &&
              h[0]?.includes('N:Chen;Alex;;;') &&
              h[0]?.includes('alex@example.com')
            )
          }, 'final vCard saved to history')
          await stage.evaluate(() => window.demo.clearFocus())
          await wait(320)
        },
        { gap: 140 }
      )

      // Calendar event
      await narrate(
        'event',
        async () => {
          const contentType = popup.locator('select').first()
          await selectLoc(contentType, 'event', { after: 200 })
          const inputs = popup.locator('div.flex.flex-col.gap-2 > input')
          await inputs.first().waitFor({ state: 'visible' })
          await wait(240)
          await clickLoc(inputs.nth(0), { after: 80 })
          const values = [
            [0, 'Product Launch'],
            [1, '20261218T100000'],
            [2, '20261218T110000'],
            [3, 'Online']
          ]
          for (const [index, value] of values) {
            await inputs.nth(index).fill(value)
            await wait(50)
          }
          await wait(440)
          await popupFrame.waitForFunction(
            () => {
              const c = document.querySelector('canvas')
              return (
                !!c && c.width > 240 && !document.querySelector('.animate-spin')
              )
            },
            undefined,
            { timeout: 15000 }
          )
          await waitFor(async () => {
            const h = await readHistory()
            return (
              h[0]?.includes('BEGIN:VEVENT') &&
              h[0]?.includes('SUMMARY:Product Launch')
            )
          }, 'final calendar event saved to history')
          await stage.evaluate(() => window.demo.clearFocus())
          await wait(320)
        },
        { gap: 140 }
      )

      // ---------------------------------------------------------------
      // Decode — free
      // ---------------------------------------------------------------
      await narrate(
        'decode',
        async () => {
          await clickLoc(tabs.nth(2), { after: 240 })
          const scanView = popup
            .locator('div.flex.flex-1.flex-col.gap-3.px-4.py-3')
            .first()
          const chooseButton = scanView.locator('button').first()
          await chooseButton.waitFor({ state: 'visible' })
          await wait(240)
          await pointAt(chooseButton)
          await stage.evaluate(() => window.demo.clickFx())
          await wait(70)
          const fileChooserPromise = stage.waitForEvent('filechooser', {
            timeout: 5000
          })
          await chooseButton.click()
          const fileChooser = await fileChooserPromise
          await fileChooser.setFiles(decodeSourcePath)
          await popup
            .locator('.break-all')
            .waitFor({ state: 'visible', timeout: 8000 })
          const decoded = (await popup.locator('.break-all').innerText()).trim()
          log('decoded text:', decoded)
          assert(decoded === DECODE_URL, `Unexpected decoded text: ${decoded}`)
          await stage.evaluate(() => window.demo.clearFocus())
          await wait(360)
        },
        { gap: 140 }
      )

      await narrate(
        'decodeBack',
        async () => {
          await wait(240)
          const generateQrButton = popup
            .locator('div.flex.flex-1.flex-col.gap-3.px-4.py-3')
            .first()
            .locator('button')
            .last()
          await clickLoc(generateQrButton, { after: 180 })
          await waitFor(async () => {
            const h = await readHistory()
            const c = await popup
              .locator('canvas')
              .evaluate((el) => ({ width: el.width, height: el.height }))
              .catch(() => null)
            return h[0] === DECODE_URL && c && c.width > 240
          }, 'decoded URL regenerated as QR code')
          await wait(260)
        },
        { gap: 140 }
      )

      // ---------------------------------------------------------------
      // Outro
      // ---------------------------------------------------------------
      await stage.evaluate(() => {
        window.demo.hideSubtitle()
        window.demo.hideCursor()
        window.demo.hideTooltip()
        window.demo.hideToast()
        window.demo.setScene('outro')
      })
      await wait(560)
      const outroLayout = await stage.evaluate(() => {
        const pick = (sel) => {
          const r = document.querySelector(sel).getBoundingClientRect()
          return {
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom
          }
        }
        return {
          left: pick('.outro-left'),
          right: pick('.outro-right'),
          foot: pick('.outro-foot')
        }
      })
      const inside = (b) =>
        b.left >= 0 && b.top >= 0 && b.right <= 1280 && b.bottom <= 800
      assert(
        inside(outroLayout.left) &&
          inside(outroLayout.right) &&
          inside(outroLayout.foot),
        `Outro overflow: ${JSON.stringify(outroLayout)}`
      )
      assert(
        outroLayout.left.right < outroLayout.right.left,
        `Outro columns overlap: ${JSON.stringify(outroLayout)}`
      )
      assert(
        outroLayout.left.bottom < outroLayout.foot.top &&
          outroLayout.right.bottom < outroLayout.foot.top,
        `Outro content overlaps footer: ${JSON.stringify(outroLayout)}`
      )
      await narrate('outro1', null, { gap: 140 })
      await narrate('outro2', null, { gap: 160 })
      await wait(900)
    } finally {
      if (recording) {
        await stage.screencast.stop()
        recording = false
      }
    }

    if (!DRY) {
      const webmDuration = Number(
        execFileSync(
          'ffprobe',
          [
            '-v',
            'error',
            '-show_entries',
            'format=duration',
            '-of',
            'default=nw=1:nk=1',
            OUT_WEBM
          ],
          { encoding: 'utf8' }
        ).trim()
      )
      log(
        'screencast saved:',
        OUT_WEBM,
        `${(fs.statSync(OUT_WEBM).size / 1024 / 1024).toFixed(1)} MB`,
        `${webmDuration.toFixed(2)}s`
      )
      assert(
        cues.length === NARRATION_IDS.length,
        `Expected ${NARRATION_IDS.length} narration cues, recorded ${cues.length}`
      )
      for (let i = 1; i < cues.length; i++) {
        assert(
          cues[i].startMs >= cues[i - 1].endMs - 1,
          `Voice cues overlap: ${cues[i - 1].id} ends ${cues[i - 1].endMs}ms, ${cues[i].id} starts ${cues[i].startMs}ms`
        )
      }
      assert(
        cues[cues.length - 1].endMs < webmDuration * 1000 - 500,
        'Video should hold after the final narration cue'
      )

      const timecode = (ms, sep) => {
        const clamped = Math.max(0, Math.round(ms))
        const h = Math.floor(clamped / 3600000)
        const m = Math.floor((clamped % 3600000) / 60000)
        const s = Math.floor((clamped % 60000) / 1000)
        const frac = clamped % 1000
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${sep}${String(frac).padStart(3, '0')}`
      }
      const maxMs = Math.floor(webmDuration * 1000)
      const srt = cues
        .map(
          (cue, index) =>
            `${index + 1}\n${timecode(cue.startMs, ',')} --> ${timecode(Math.min(cue.endMs, maxMs), ',')}\n${cue.text}\n`
        )
        .join('\n')
      const vtt =
        'WEBVTT\n\n' +
        cues
          .map(
            (cue) =>
              `${timecode(cue.startMs, '.')} --> ${timecode(Math.min(cue.endMs, maxMs), '.')}\n${cue.text}\n`
          )
          .join('\n')
      fs.writeFileSync(OUT_SRT, srt)
      fs.writeFileSync(OUT_VTT, vtt)
      log('subtitles saved:', OUT_SRT, 'and', OUT_VTT)

      if (!NO_AUDIO) {
        const timeline = cues.map((cue) => ({
          id: cue.id,
          text: cue.text,
          startMs: Math.round(cue.startMs),
          endMs: Math.round(cue.endMs),
          audio: cue.audio || ''
        }))
        assert(
          timeline.every((cue) => cue.audio),
          'Every narration cue must have a TTS clip'
        )
        const timelinePath = path.join(WORK, 'timeline.json')
        fs.writeFileSync(timelinePath, JSON.stringify(timeline, null, 2))

        let musicPath = ''
        if (!NO_MUSIC) {
          musicPath = path.join(WORK, 'music.wav')
          log('synthesizing original music bed...')
          execFileSync(
            'python3',
            [
              path.join(HERE, 'make-music.py'),
              '--duration',
              String(webmDuration),
              '--out',
              musicPath
            ],
            { stdio: 'inherit' }
          )
        }
        const mixPath = path.join(WORK, 'mix.wav')
        const mixArgs = [
          path.join(HERE, 'mix-audio.py'),
          '--timeline',
          timelinePath,
          '--duration',
          String(webmDuration),
          '--out',
          mixPath
        ]
        if (musicPath) mixArgs.push('--music', musicPath)
        else mixArgs.push('--no-music')
        execFileSync('python3', mixArgs, { stdio: 'inherit' })

        const fadeStart = Math.max(0, webmDuration - 0.9)
        execFileSync(
          'ffmpeg',
          [
            '-y',
            '-hide_banner',
            '-loglevel',
            'error',
            '-i',
            OUT_WEBM,
            '-i',
            mixPath,
            '-vf',
            'fps=30,scale=1280:800:flags=lanczos,format=yuv420p',
            '-c:v',
            'libx264',
            '-preset',
            'slow',
            '-crf',
            '19',
            '-movflags',
            '+faststart',
            '-af',
            `loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=out:st=${fadeStart.toFixed(2)}:d=0.9`,
            '-c:a',
            'aac',
            '-b:a',
            '192k',
            '-ar',
            '44100',
            '-ac',
            '2',
            '-t',
            webmDuration.toFixed(3),
            OUT_MP4
          ],
          { stdio: 'inherit' }
        )
      } else {
        execFileSync(
          'ffmpeg',
          [
            '-y',
            '-hide_banner',
            '-loglevel',
            'error',
            '-i',
            OUT_WEBM,
            '-vf',
            'fps=30,scale=1280:800:flags=lanczos,format=yuv420p',
            '-c:v',
            'libx264',
            '-preset',
            'slow',
            '-crf',
            '19',
            '-movflags',
            '+faststart',
            '-an',
            OUT_MP4
          ],
          { stdio: 'inherit' }
        )
      }
      log(
        'mp4 saved:',
        OUT_MP4,
        `${(fs.statSync(OUT_MP4).size / 1024 / 1024).toFixed(1)} MB`
      )

      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-hide_banner',
          '-loglevel',
          'error',
          '-ss',
          posterAt.toFixed(2),
          '-i',
          OUT_MP4,
          '-frames:v',
          '1',
          '-update',
          '1',
          OUT_POSTER
        ],
        { stdio: 'inherit' }
      )
      const poster = pngSize(OUT_POSTER)
      log(
        'poster saved:',
        OUT_POSTER,
        `${poster.width}x${poster.height}`,
        'at',
        `${posterAt.toFixed(2)}s`
      )

      // --- Final container verification ---
      const probe = JSON.parse(
        execFileSync(
          'ffprobe',
          [
            '-v',
            'error',
            '-show_entries',
            'format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels',
            '-of',
            'json',
            OUT_MP4
          ],
          { encoding: 'utf8' }
        )
      )
      const video = probe.streams.find((s) => s.codec_type === 'video')
      const audio = probe.streams.find((s) => s.codec_type === 'audio')
      assert(
        video &&
          video.codec_name === 'h264' &&
          video.width === 1280 &&
          video.height === 800 &&
          video.r_frame_rate === '30/1',
        `Unexpected video stream: ${JSON.stringify(video)}`
      )
      const outDuration = Number(probe.format.duration)
      assert(
        Math.abs(outDuration - webmDuration) <= 0.3,
        `MP4 duration ${outDuration}s drifted from screencast ${webmDuration}s`
      )
      if (!NO_AUDIO) {
        assert(
          audio &&
            audio.codec_name === 'aac' &&
            Number(audio.channels) === 2 &&
            Number(audio.sample_rate) === 44100,
          `Unexpected audio stream: ${JSON.stringify(audio)}`
        )
        const vol = spawnSync(
          'ffmpeg',
          [
            '-hide_banner',
            '-nostats',
            '-i',
            OUT_MP4,
            '-vn',
            '-af',
            'volumedetect',
            '-f',
            'null',
            '-'
          ],
          { encoding: 'utf8' }
        )
        const volText = `${vol.stderr || ''}${vol.stdout || ''}`
        const mean = /mean_volume:\s*(-?[\d.]+) dB/.exec(volText)
        const max = /max_volume:\s*(-?[\d.]+) dB/.exec(volText)
        assert(mean && max, 'Could not measure final audio volume')
        log(`audio loudness: mean ${mean[1]} dB, max ${max[1]} dB`)
        assert(
          Number(max[1]) > -6 && Number(mean[1]) > -35,
          `Mixed audio looks wrong: mean=${mean[1]} dB max=${max[1]} dB`
        )
      } else {
        assert(!audio, 'Silent --no-audio output should not contain an audio stream')
      }
      log(
        `verified: h264 1280x800 30fps, ${outDuration.toFixed(2)}s, ` +
          (NO_AUDIO ? 'no audio' : 'aac 44.1k stereo') +
          `, ${cues.length} subtitle cues`
      )
    } else {
      log('DRY RUN OK — interactions, layout and assertions passed')
    }
  } finally {
    if (context) await context.close().catch(() => {})
    fs.rmSync(WORK, { recursive: true, force: true })
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
