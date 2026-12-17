import fs from 'node:fs'
import type { BrowserContext, Download, Page } from '@playwright/test'
import { expect } from '@playwright/test'

export const QR_TEXT = 'https://example.com/'

export interface ProbeResult {
  size: [number, number]
  background: number[]
  locatorCorner: number[]
  foregroundModules: number
  squareCorners: number
  roundCorners: number
}

export async function openExtensionPage(
  context: BrowserContext,
  extensionId: string,
  path: string
): Promise<Page> {
  const page = await context.newPage()
  await page.goto(`chrome-extension://${extensionId}/${path}`)
  return page
}

export async function openPopup(
  context: BrowserContext,
  extensionId: string
): Promise<Page> {
  const page = await openExtensionPage(context, extensionId, 'popup.html')
  const input = page.locator('input.chromium-input').first()

  // Wait for the initial auto-fill, then set a known URL so canvas geometry is
  // deterministic regardless of the extension's random ID.
  await expect(input).not.toHaveValue('')
  await input.fill('')
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas')
    return !!canvas && canvas.width === 240 && canvas.height === 240
  })
  await input.fill(QR_TEXT)
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas')
    return !!canvas && canvas.width === 450 && canvas.height === 450
  })
  return page
}

export async function setColorInput(
  page: Page,
  index: number,
  value: string
): Promise<void> {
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

export const pngSize = (
  filePath: string
): { width: number; height: number } => {
  const buffer = fs.readFileSync(filePath)
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

export async function downloadBy(
  page: Page,
  action: () => Promise<void>
): Promise<Download> {
  const [download] = await Promise.all([page.waitForEvent('download'), action()])
  return download
}

interface ProbeSource {
  width: number
  height: number
  data: Uint8ClampedArray
}

function runProbe(
  width: number,
  height: number,
  data: Uint8ClampedArray,
  scale: number
): ProbeResult {
  const at = (x: number, y: number) => {
    const i = (y * width + x) * 4
    return [data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!]
  }
  const background = at(0, 0)
  const sameAsBackground = (p: number[]) =>
    Math.abs(p[0]! - background[0]!) <= 8 &&
    Math.abs(p[1]! - background[1]!) <= 8 &&
    Math.abs(p[2]! - background[2]!) <= 8 &&
    p[3] === background[3]

  const margin = 40 * scale
  const moduleSize = 10 * scale
  const n = Math.round((width - margin * 2) / moduleSize)
  const inLocator = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7)
  // The center logo/cutout can overlap data modules; skip that region.
  const inLogoZone = (x: number, y: number) =>
    x >= 14 && x <= 27 && y >= 14 && y <= 27

  let foregroundModules = 0
  let squareCorners = 0
  let roundCorners = 0
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (inLocator(x, y) || inLogoZone(x, y)) continue
      const center = at(
        margin + x * moduleSize + Math.floor(moduleSize / 2),
        margin + y * moduleSize + Math.floor(moduleSize / 2)
      )
      if (sameAsBackground(center)) continue
      foregroundModules++
      const corner = at(
        margin + x * moduleSize + scale,
        margin + y * moduleSize + scale
      )
      if (sameAsBackground(corner)) roundCorners++
      else squareCorners++
    }
  }

  return {
    size: [width, height],
    background,
    locatorCorner: at(margin + scale, margin + scale),
    foregroundModules,
    squareCorners,
    roundCorners
  }
}

export async function probeCanvas(
  page: Page,
  scale: number
): Promise<ProbeResult> {
  const source = await page.evaluate((): ProbeSource => {
    const canvas = document.querySelector('canvas')
    if (!canvas) throw new Error('canvas not found')
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2d context not found')
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
    return { width: image.width, height: image.height, data: image.data }
  })
  // Probe inside Node: `source.data` is a typed array transferred once.
  return runProbe(source.width, source.height, source.data, scale)
}

export async function probePng(
  page: Page,
  filePath: string,
  scale: number
): Promise<ProbeResult> {
  const base64 = fs.readFileSync(filePath).toString('base64')
  const source = await page.evaluate(
    async ({ base64 }): Promise<ProbeSource> => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + base64
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('2d context not found')
      ctx.drawImage(img, 0, 0)
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
      return { width: image.width, height: image.height, data: image.data }
    },
    { base64 }
  )
  return runProbe(source.width, source.height, source.data, scale)
}
