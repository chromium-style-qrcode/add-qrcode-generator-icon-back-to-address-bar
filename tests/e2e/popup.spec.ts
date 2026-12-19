import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { test, expect } from './fixtures'
import {
  downloadBy,
  openExtensionPage,
  openPopup,
  pngSize,
  probeCanvas,
  probePng,
  setColorInput
} from './helpers'

const FIXTURE_DIR = path.dirname(fileURLToPath(import.meta.url))

const PRO_LICENSE = {
  plan: 'pro',
  key: 'TEST-KEY',
  activatedAt: 1,
  validatedAt: 1,
  error: null
}

const countGreenPixels = (page: Parameters<typeof probeCanvas>[0]) =>
  page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    if (!canvas) throw new Error('canvas not found')
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2d context not found')
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    let count = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 1]! > 200 && data[i]! < 80 && data[i + 2]! < 80) count++
    }
    return count
  })

test('applies style settings to the popup and 1x PNG; free users are gated from 2x/4x', async ({
  extension
}) => {
  const options = await openExtensionPage(
    extension.context,
    extension.extensionId,
    'configuration.html'
  )
  const selects = options.locator('select')
  await selects.nth(0).selectOption('squares')
  await selects.nth(1).selectOption('square')
  await setColorInput(options, 0, '#ff0000')
  await setColorInput(options, 1, '#0000ff')
  // The Save button is the last button in the Reset/Save action group; this
  // stays stable across locales and when a custom logo adds a Remove button.
  await options.locator('div.flex.gap-3 > button').last().click()
  await expect
    .poll(() =>
      options.evaluate(
        () =>
          new Promise<Record<string, unknown>>((resolve) => {
            chrome.storage.sync.get(
              [
                'moduleStyle',
                'locatorStyle',
                'foregroundColor',
                'backgroundColor'
              ],
              (result) => resolve(result as unknown as Record<string, unknown>)
            )
          })
      )
    )
    .toEqual({
      moduleStyle: 'squares',
      locatorStyle: 'square',
      foregroundColor: '#ff0000',
      backgroundColor: '#0000ff'
    })
  await options.close()

  const popup = await openPopup(extension.context, extension.extensionId)
  const canvasProbe = await probeCanvas(popup, 1)
  expect(canvasProbe.size).toEqual([450, 450])
  expect(canvasProbe.background).toEqual([0, 0, 255, 255])
  await expect
    .poll(() =>
      popup
        .locator('.chromium-qr-container')
        .evaluate((el) => getComputedStyle(el).backgroundColor)
    )
    .toBe('rgb(0, 0, 255)')
  expect(canvasProbe.locatorCorner).toEqual([255, 0, 0, 255])
  expect(canvasProbe.foregroundModules).toBeGreaterThan(0)
  expect(canvasProbe.squareCorners).toBeGreaterThan(0)
  expect(canvasProbe.roundCorners).toBe(0)

  const downloads: string[] = []
  popup.on('download', (download) =>
    downloads.push(download.suggestedFilename())
  )

  await popup.locator('button[aria-haspopup="menu"]').click()
  const items = popup.getByRole('menuitemradio')
  await expect(items).toHaveCount(3)
  await expect(items.nth(0)).toContainText('PNG 1×')
  await expect(items.nth(1)).toContainText('PNG 2×')
  await expect(items.nth(1)).toContainText('Pro')
  await expect(items.nth(2)).toContainText('PNG 4×')
  await expect(items.nth(2)).toContainText('Pro')

  const [pricing] = await Promise.all([
    extension.context.waitForEvent('page'),
    items.nth(2).click()
  ])
  await expect.poll(() => pricing.url()).toMatch(/\/pricing(\.html)?$/)
  await pricing.close()
  await popup.waitForTimeout(300)
  expect(downloads).toEqual([])

  const download = await downloadBy(popup, async () => {
    await popup
      .locator(
        '.chromium-button-container .relative > button:not([aria-haspopup])'
      )
      .click()
  })
  expect(download.suggestedFilename()).toBe('qrcode_example.com.png')
  const filePath = await download.path()
  expect(filePath).toBeTruthy()
  expect(pngSize(filePath!)).toEqual({ width: 450, height: 450 })
  const pngProbe = await probePng(popup, filePath!, 1)
  expect(pngProbe.background).toEqual([0, 0, 255, 255])
  expect(pngProbe.locatorCorner).toEqual([255, 0, 0, 255])
  expect(pngProbe.squareCorners).toBeGreaterThan(0)
  expect(pngProbe.roundCorners).toBe(0)
  await popup.close()
})

test('Pro users export native-resolution 2x/4x PNGs and SVG in the configured style', async ({
  extension
}) => {
  const setup = await openExtensionPage(
    extension.context,
    extension.extensionId,
    'popup.html'
  )
  await setup.evaluate((license) => {
    return chrome.storage.sync.set({
      license,
      moduleStyle: 'squares',
      locatorStyle: 'square',
      showLogo: true,
      customLogo: null
    })
  }, PRO_LICENSE)
  await setup.close()

  const popup = await openPopup(extension.context, extension.extensionId)
  const canvasProbe = await probeCanvas(popup, 1)
  expect(canvasProbe.locatorCorner).toEqual([0, 0, 0, 255])
  expect(canvasProbe.roundCorners).toBe(0)

  const openMenu = () =>
    popup.locator('button[aria-haspopup="menu"]').click()

  await openMenu()
  const download2x = await downloadBy(popup, async () => {
    await popup.getByRole('menuitemradio', { name: /PNG 2×/ }).click()
  })
  expect(download2x.suggestedFilename()).toBe('qrcode_example.com@2x.png')
  const path2x = await download2x.path()
  expect(pngSize(path2x!)).toEqual({ width: 900, height: 900 })
  const probe2x = await probePng(popup, path2x!, 2)
  expect(probe2x.locatorCorner).toEqual([0, 0, 0, 255])
  expect(probe2x.squareCorners).toBeGreaterThan(0)
  expect(probe2x.roundCorners).toBe(0)

  await openMenu()
  const download4x = await downloadBy(popup, async () => {
    await popup.getByRole('menuitemradio', { name: /PNG 4×/ }).click()
  })
  expect(download4x.suggestedFilename()).toBe('qrcode_example.com@4x.png')
  const path4x = await download4x.path()
  expect(pngSize(path4x!)).toEqual({ width: 1800, height: 1800 })
  const probe4x = await probePng(popup, path4x!, 4)
  expect(probe4x.locatorCorner).toEqual([0, 0, 0, 255])
  expect(probe4x.squareCorners).toBeGreaterThan(0)
  expect(probe4x.roundCorners).toBe(0)

  const svgDownload = await downloadBy(popup, async () => {
    await popup.locator('.chromium-button-container > button').last().click()
  })
  expect(svgDownload.suggestedFilename()).toBe('qrcode.svg')
  const svgPath = await svgDownload.path()
  expect(svgPath).toBeTruthy()
  const svg = fs.readFileSync(svgPath!, 'utf8')
  expect(svg).toContain('<svg')
  expect(svg).not.toContain('<circle')
  expect(svg).toContain('rx="0"')
  expect(svg).toMatch(/<image[^>]*width="80" height="88"/)
  await popup.close()
})

test('custom logo keeps its aspect ratio and the show-logo toggle applies to canvas and SVG', async ({
  extension
}) => {
  const options = await openExtensionPage(
    extension.context,
    extension.extensionId,
    'configuration.html'
  )
  await options
    .locator('#logo')
    .setInputFiles(path.join(FIXTURE_DIR, 'fixtures/logo-40x20-green.png'))
  await expect(options.locator('img[alt="logo-preview"]')).toBeVisible()
  await options.evaluate((license) => {
    return chrome.storage.sync.set({ license })
  }, PRO_LICENSE)
  await options.locator('div.flex.gap-3 > button').last().click()
  await expect
    .poll(() =>
      options.evaluate(
        () =>
          new Promise<boolean>((resolve) => {
            chrome.storage.sync.get('customLogo', (result) => {
              resolve(
                Boolean(
                  (result as unknown as Record<string, unknown>).customLogo
                )
              )
            })
          })
      )
    )
    .toBe(true)
  await options.close()

  const popup = await openPopup(extension.context, extension.extensionId)
  const greenBounds = await popup.evaluate(() => {
    const canvas = document.querySelector('canvas')
    if (!canvas) throw new Error('canvas not found')
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2d context not found')
    const { data, width, height } = ctx.getImageData(
      0,
      0,
      canvas.width,
      canvas.height
    )
    let minX = width
    let maxX = -1
    let minY = height
    let maxY = -1
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4
        if (data[i + 1]! > 200 && data[i]! < 80 && data[i + 2]! < 80) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
    return {
      minX,
      maxX,
      minY,
      maxY,
      width: maxX - minX + 1,
      height: maxY - minY + 1
    }
  })
  // A 40x20 logo must fit into the 80x88 box as 80x40, not be stretched to 80x88.
  expect(greenBounds).toEqual({
    minX: 185,
    maxX: 264,
    minY: 205,
    maxY: 244,
    width: 80,
    height: 40
  })
  expect(await countGreenPixels(popup)).toBeGreaterThan(0)

  const svgWithLogo = await downloadBy(popup, async () => {
    await popup.locator('.chromium-button-container > button').last().click()
  })
  const svgWithLogoText = fs.readFileSync(
    (await svgWithLogo.path())!,
    'utf8'
  )
  expect(svgWithLogoText).toContain(
    '<image href="data:image/png;base64,'
  )
  expect(svgWithLogoText).toMatch(/x="185" y="205" width="80" height="40"/)

  await popup.evaluate(() => chrome.storage.sync.set({ showLogo: false }))
  await expect.poll(() => countGreenPixels(popup)).toBe(0)

  const svgWithoutLogo = await downloadBy(popup, async () => {
    await popup.locator('.chromium-button-container > button').last().click()
  })
  const svgWithoutLogoText = fs.readFileSync(
    (await svgWithoutLogo.path())!,
    'utf8'
  )
  expect(svgWithoutLogoText).not.toContain('<image')
  await popup.close()
})
