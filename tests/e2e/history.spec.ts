import type { Page } from '@playwright/test'

import { test, expect } from './fixtures'
import { openExtensionPage, openPopup, QR_TEXT } from './helpers'

const PRO_LICENSE = {
  plan: 'pro',
  key: 'TEST-KEY',
  activatedAt: 1,
  validatedAt: 1,
  error: null
}

const readHistory = (page: Page): Promise<string[]> =>
  page.evaluate(async () => {
    const { history } = await chrome.storage.local.get('history')
    return Array.isArray(history)
      ? (history as Array<{ text: string }>).map((item) => item.text)
      : []
  })

const resetHistory = async (page: Page) => {
  await page.evaluate(() => chrome.storage.local.remove('history'))
  await expect.poll(() => readHistory(page)).toEqual([])
}

test('long history scrolls inside the list without growing the popup', async ({
  extension
}) => {
  const popup = await openPopup(extension.context, extension.extensionId)
  await expect.poll(() => readHistory(popup)).toContain(QR_TEXT)
  await resetHistory(popup)

  const items = Array.from({ length: 60 }, (_, i) => ({
    text: `https://example.com/history-item-${i}`,
    ts: Date.now() - i * 1000
  }))
  await popup.evaluate(
    (history) => chrome.storage.local.set({ history }),
    items
  )

  const tabs = popup.locator('div.flex.gap-1.border-b > button')
  await tabs.nth(3).click()
  const list = popup.locator('ul')
  await expect(list.locator('li')).toHaveCount(items.length)

  const layout = await popup.evaluate(() => {
    const bubble = document.querySelector('.chromium-bubble')
    const ul = document.querySelector('ul')
    if (!bubble || !ul) throw new Error('popup layout not found')
    return {
      bubbleClientHeight: bubble.clientHeight,
      bubbleScrollHeight: bubble.scrollHeight,
      docClientHeight: document.documentElement.clientHeight,
      docScrollHeight: document.documentElement.scrollHeight,
      listClientHeight: ul.clientHeight,
      listScrollHeight: ul.scrollHeight,
      overflowY: getComputedStyle(ul).overflowY,
      scrollbarWidth: getComputedStyle(ul).scrollbarWidth
    }
  })
  expect(layout.bubbleScrollHeight).toBe(layout.bubbleClientHeight)
  expect(layout.docScrollHeight).toBeLessThanOrEqual(layout.docClientHeight)
  expect(layout.listScrollHeight).toBeGreaterThan(layout.listClientHeight)
  expect(layout.overflowY).toBe('auto')
  expect(layout.scrollbarWidth).toBe('thin')

  const scrollTop = await list.evaluate((el) => {
    el.scrollTop = 120
    return el.scrollTop
  })
  expect(scrollTop).toBeGreaterThan(0)
  await popup.close()
})

test('typing a new URL records only the final, generated value in history', async ({
  extension
}) => {
  const popup = await openPopup(extension.context, extension.extensionId)
  await expect.poll(() => readHistory(popup)).toContain(QR_TEXT)
  await resetHistory(popup)

  // Switching tabs must not re-record an already-saved (or cleared) QR.
  // Tab buttons are picked by position so the test is locale-independent.
  const tabs = popup.locator('div.flex.gap-1.border-b > button')
  await tabs.nth(3).click()
  await tabs.nth(0).click()
  await popup.waitForTimeout(500)
  expect(await readHistory(popup)).toEqual([])

  const input = popup.locator('input.chromium-input').first()
  const nextText = 'https://example.com/typed-path'
  await input.fill('')
  await input.pressSequentially(nextText, { delay: 15 })

  await expect.poll(() => readHistory(popup)).toEqual([nextText])
  await popup.waitForTimeout(600)
  expect(await readHistory(popup)).toEqual([nextText])
  await popup.close()
})

test('filling a vCard form records only the final, generated contact', async ({
  extension
}) => {
  const seed = await openExtensionPage(
    extension.context,
    extension.extensionId,
    'popup.html'
  )
  await seed.evaluate(
    (license) => chrome.storage.sync.set({ license }),
    PRO_LICENSE
  )
  await seed.close()

  const setup = await openPopup(extension.context, extension.extensionId)
  await expect.poll(() => readHistory(setup)).toContain(QR_TEXT)
  await resetHistory(setup)

  const select = setup.locator('select').first()
  await select.selectOption('vcard')
  // Type immediately, while the previous QR is still on screen during the
  // debounce window, then fill every field faster than the 300ms debounce.
  // vCard inputs are addressed by position (first name, last name, phone,
  // email, organization) so the test does not depend on the UI language.
  const inputs = setup.locator('div.flex.flex-col.gap-2 > input')
  const fields: Array<[number, string]> = [
    [0, 'Alex'],
    [1, 'Chen'],
    [4, 'Acme Studio'],
    [2, '+1 555 0100'],
    [3, 'alex@example.com']
  ]
  for (const [index, value] of fields) {
    await inputs.nth(index).pressSequentially(value, { delay: 15 })
  }

  const expected = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'N:Chen;Alex;;;',
    'ORG:Acme Studio',
    'TEL:+1 555 0100',
    'EMAIL:alex@example.com',
    'END:VCARD'
  ].join('\n')

  await expect.poll(() => readHistory(setup)).toEqual([expected])
  await setup.waitForTimeout(600)
  expect(await readHistory(setup)).toEqual([expected])
  await setup.close()
})
