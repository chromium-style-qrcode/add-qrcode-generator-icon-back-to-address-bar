import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  test as base,
  chromium,
  type BrowserContext
} from '@playwright/test'

export const EXTENSION_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../.output/chrome-mv3'
)

export interface ExtensionSession {
  context: BrowserContext
  extensionId: string
}

export const test = base.extend<{ extension: ExtensionSession }>({
  extension: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      headless: true,
      locale: 'en-US',
      acceptDownloads: true,
      args: [
        `--disable-extensions-except=${EXTENSION_PATH}`,
        `--load-extension=${EXTENSION_PATH}`
      ]
    })
    try {
      let serviceWorker = context.serviceWorkers()[0]
      if (!serviceWorker) {
        serviceWorker = await context.waitForEvent('serviceworker')
      }
      const extensionId = serviceWorker.url().split('/')[2]!
      await use({ context, extensionId })
    } finally {
      await context.close()
    }
  }
})

export { expect } from '@playwright/test'
