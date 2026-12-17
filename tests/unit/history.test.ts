import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  addHistoryItem,
  clearHistory,
  getHistoryLimit,
  loadHistory
} from '../../src/lib/history'

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

const installFakeChrome = (latencyMs = 0) => {
  const store: Record<string, unknown> = {}
  const chrome = {
    storage: {
      local: {
        async get(key: string) {
          await delay(latencyMs)
          return key in store ? { [key]: clone(store[key]) } : {}
        },
        async set(items: Record<string, unknown>) {
          await delay(latencyMs)
          for (const [key, value] of Object.entries(items)) {
            store[key] = clone(value)
          }
        },
        async remove(key: string) {
          await delay(latencyMs)
          delete store[key]
        }
      }
    }
  }
  vi.stubGlobal('chrome', chrome)
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('history storage', () => {
  it('uses different limits for free and Pro', () => {
    expect(getHistoryLimit('free')).toBe(50)
    expect(getHistoryLimit('pro')).toBe(500)
  })

  it('serializes concurrent writes so no entries are lost', async () => {
    installFakeChrome(10)

    await Promise.all([
      addHistoryItem('first'),
      addHistoryItem('second'),
      addHistoryItem('third')
    ])

    const items = await loadHistory()
    expect(items.map((item) => item.text)).toEqual(['third', 'second', 'first'])
  })

  it('does not let a pending add resurrect items after clear', async () => {
    installFakeChrome(10)

    await Promise.all([addHistoryItem('late'), clearHistory()])

    expect(await loadHistory()).toEqual([])
  })

  it('dedupes entries, keeps the newest first and enforces the free limit', async () => {
    installFakeChrome()

    for (let i = 0; i < 55; i++) {
      await addHistoryItem(`item-${i}`)
    }
    await addHistoryItem('item-10')

    const items = await loadHistory()
    expect(items).toHaveLength(50)
    expect(items[0]?.text).toBe('item-10')
    expect(items.filter((item) => item.text === 'item-10')).toHaveLength(1)
  })

  it('keeps up to 500 entries on the Pro plan', async () => {
    installFakeChrome()

    for (let i = 0; i < 505; i++) {
      await addHistoryItem(`pro-item-${i}`, 'pro')
    }

    const items = await loadHistory()
    expect(items).toHaveLength(500)
    expect(items[0]?.text).toBe('pro-item-504')
  })
})
