// Captures real extension UI states with Playwright for store screenshots.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC_EXT = path.join(ROOT, '.output/chrome-mv3')
const OUT_DIR = process.argv[2] || path.join(os.tmpdir(), 'qr-store-captures')

const HERO_URL = 'https://add-qr-code-generator-icon-back-to-address-bar.dev/'

const PRO_LICENSE = {
  plan: 'pro',
  key: 'STORE-SCREENSHOT',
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
  backgroundColor: '#ffffff'
}

const prepareEnglishExtension = () => {
  const tmpExt = fs.mkdtempSync(path.join(os.tmpdir(), 'qr-store-ext-'))
  fs.cpSync(SRC_EXT, tmpExt, { recursive: true })
  const localesDir = path.join(tmpExt, '_locales')
  for (const name of fs.readdirSync(localesDir)) {
    if (name !== 'en') fs.rmSync(path.join(localesDir, name), { recursive: true })
  }
  return tmpExt
}

const setColorInput = async (page, index, value) => {
  await page
    .locator('input[type="color"]')
    .nth(index)
    .evaluate((element, color) => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      )?.set
      setter?.call(element, color)
      element.dispatchEvent(new Event('input', { bubbles: true }))
      element.dispatchEvent(new Event('change', { bubbles: true }))
    }, value)
}

const main = async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true })
  const extDir = prepareEnglishExtension()
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    headless: true,
    locale: 'en-US',
    deviceScaleFactor: 2,
    acceptDownloads: true,
    viewport: { width: 1280, height: 1200 },
    args: [
      `--disable-extensions-except=${extDir}`,
      `--load-extension=${extDir}`
    ]
  })

  try {
    let [serviceWorker] = context.serviceWorkers()
    if (!serviceWorker) {
      serviceWorker = await context.waitForEvent('serviceworker')
    }
    const extensionId = serviceWorker.url().split('/')[2]
    const baseUrl = `chrome-extension://${extensionId}`

    const openPopup = async () => {
      const page = await context.newPage()
      await page.goto(`${baseUrl}/popup.html`)
      await page.waitForSelector('.chromium-bubble')
      await page.waitForSelector('input.chromium-input')
      return page
    }

    const setPopupText = async (page, text) => {
      const input = page.locator('input.chromium-input').first()
      await input.fill('')
      await page.waitForFunction(() => {
        const canvas = document.querySelector('canvas')
        return !!canvas && canvas.width === 240 && canvas.height === 240
      })
      await input.fill(text)
      await page.waitForFunction(
        () => {
          const canvas = document.querySelector('canvas')
          return !!canvas && canvas.width > 240 && !document.querySelector('.animate-spin')
        },
        undefined,
        { timeout: 10000 }
      )
      await page.waitForTimeout(250)
      await input.blur().catch(() => {})
      await page.waitForTimeout(100)
    }

    const capturePopup = async (page, name) => {
      await page
        .locator('.chromium-bubble')
        .screenshot({ path: path.join(OUT_DIR, name), animations: 'disabled' })
      console.log('captured', name)
    }

    const captureEl = async (page, selector, name) => {
      await page
        .locator(selector)
        .first()
        .screenshot({ path: path.join(OUT_DIR, name), animations: 'disabled' })
      console.log('captured', name)
    }

    const seed = async (values) => {
      const page = await context.newPage()
      await page.goto(`${baseUrl}/popup.html`)
      await page.evaluate((vals) => chrome.storage.sync.set(vals), values)
      await page.close()
    }

    // 1. Hero popup — free plan, default Chromium style.
    {
      const popup = await openPopup()
      await setPopupText(popup, HERO_URL)
      await capturePopup(popup, 'popup_hero.png')
      await popup.close()
    }

    // 2. Options card + styled popup (squares, square locators, Chrome blue).
    {
      const options = await context.newPage()
      await options.goto(`${baseUrl}/configuration.html`)
      await options.waitForSelector('select')
      await options.locator('select').nth(0).selectOption('squares')
      await options.locator('select').nth(1).selectOption('square')
      await setColorInput(options, 0, '#1a73e8')
      await setColorInput(options, 1, '#ffffff')
      await options.waitForTimeout(150)
      await captureEl(options, '.max-w-2xl', 'options_full.png')
      // Also capture just the style card without the license section.
      await captureEl(options, '.bg-card.space-y-6', 'options_card.png')
      await options.locator('div.flex.gap-3 > button').last().click()
      await options.waitForTimeout(350)
      await captureEl(options, '.max-w-2xl', 'options_full_saved.png')
      await options.close()

      const popup = await openPopup()
      await setPopupText(popup, HERO_URL)
      await capturePopup(popup, 'popup_styled.png')
      await popup.close()
    }

    // 3. Pro download menu + batch view.
    await seed({
      license: PRO_LICENSE,
      ...DEFAULT_STYLE
    })
    {
      const popup = await openPopup()
      await setPopupText(popup, HERO_URL)
      await popup.locator('button[aria-haspopup="menu"]').click()
      await popup.waitForSelector('[role="menuitemradio"]')
      await popup.waitForTimeout(200)
      await capturePopup(popup, 'popup_menu.png')

      // Batch tab.
      await popup.keyboard.press('Escape')
      await popup.getByRole('button', { name: 'Batch', exact: true }).click()
      await popup.waitForSelector('textarea')
      await popup
        .locator('textarea')
        .fill(
          [
            'https://example.com/',
            'https://example.org/docs',
            'https://example.net/pricing',
            'Hello from QR Code Generator'
          ].join('\n')
        )
      await popup.waitForTimeout(200)
      await capturePopup(popup, 'popup_batch.png')
      await popup.close()
    }

    // 4. Contact (vCard) form.
    {
      const popup = await openPopup()
      await popup.locator('select').first().selectOption('vcard')
      await popup.waitForSelector('input[placeholder="First name"]')
      const inputs = popup.locator('input.chromium-input')
      const values = ['Alex', 'Chen', '+1 555 0100', 'alex@example.com', 'Example Studio']
      for (let i = 0; i < values.length; i++) {
        await inputs.nth(i).fill(values[i])
      }
      await popup.waitForFunction(() => {
        const canvas = document.querySelector('canvas')
        return !!canvas && canvas.width > 240 && !document.querySelector('.animate-spin')
      })
      await popup.waitForTimeout(250)
      await capturePopup(popup, 'popup_contact.png')
      await popup.close()
    }

    // 5. Calendar event form.
    {
      const popup = await openPopup()
      await popup.locator('select').first().selectOption('event')
      await popup.waitForSelector('input[placeholder="Event title"]')
      const inputs = popup.locator('input.chromium-input')
      const values = ['Product Launch', '20261218T100000', '20261218T110000', 'Online']
      for (let i = 0; i < values.length; i++) {
        await inputs.nth(i).fill(values[i])
      }
      await popup.waitForFunction(() => {
        const canvas = document.querySelector('canvas')
        return !!canvas && canvas.width > 240 && !document.querySelector('.animate-spin')
      })
      await popup.waitForTimeout(250)
      await capturePopup(popup, 'popup_event.png')
      await popup.close()
    }

    // 6. History view with seeded entries.
    {
      const popup = await openPopup()
      await popup.waitForTimeout(800)
      await popup.evaluate(() => {
        const items = [
          { text: 'https://add-qr-code-generator-icon-back-to-address-bar.dev/', ts: Date.now() },
          { text: 'https://github.com/chromium-style-qrcode/add-qrcode-generator-icon-back-to-address-bar', ts: Date.now() - 60000 },
          { text: 'https://example.com/pricing', ts: Date.now() - 120000 },
          { text: 'https://example.com/docs/getting-started', ts: Date.now() - 180000 },
          { text: 'alex@example.com', ts: Date.now() - 240000 },
          { text: 'Product Launch — 2026-12-18 10:00', ts: Date.now() - 300000 }
        ]
        return chrome.storage.local.set({ history: items })
      })
      await popup.getByRole('button', { name: 'History', exact: true }).click()
      await popup.waitForSelector('ul li button')
      await popup.waitForTimeout(400)
      await capturePopup(popup, 'popup_history.png')
      await popup.close()
    }

    // 7. Decode view with a real decoded result.
    {
      // Generate a plain square QR code (better fallback decoding) and download it.
      await seed({
        ...DEFAULT_STYLE,
        moduleStyle: 'squares',
        locatorStyle: 'square',
        showLogo: false
      })
      const generator = await openPopup()
      await setPopupText(generator, 'https://example.com/decode-me')
      const [download] = await Promise.all([
        generator.waitForEvent('download'),
        generator.locator('.chromium-button-container .relative > button:not([aria-haspopup])').click()
      ])
      const sourcePath = path.join(OUT_DIR, 'decode-source.png')
      await download.saveAs(sourcePath)
      await generator.close()

      const popup = await openPopup()
      await popup.getByRole('button', { name: 'Decode', exact: true }).click()
      await popup.waitForSelector('input[type="file"]', { state: 'attached' })
      await popup.locator('input[type="file"]').setInputFiles(sourcePath)
      try {
        await popup.waitForSelector('.break-all', { timeout: 6000 })
      } catch {
        console.log('decode result did not appear in time')
      }
      await popup.waitForTimeout(300)
      console.log('decode text:', (await popup.locator('body').innerText()).slice(0, 400).replace(/\n+/g, ' | '))
      await capturePopup(popup, 'popup_decode.png')
      await popup.close()
      await seed({ ...DEFAULT_STYLE })
    }

    // Dump sizes for layout planning.
    for (const file of fs.readdirSync(OUT_DIR).sort()) {
      const data = fs.readFileSync(path.join(OUT_DIR, file))
      // PNG dimensions at bytes 16..24
      console.log(file, data.readUInt32BE(16) + 'x' + data.readUInt32BE(20))
    }
  } finally {
    await context.close()
    fs.rmSync(extDir, { recursive: true, force: true })
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
