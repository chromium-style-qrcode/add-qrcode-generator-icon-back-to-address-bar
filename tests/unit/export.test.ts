import { describe, expect, it } from 'vitest'

import { qrToSvg } from '../../src/lib/export'

const SIZE = 21

const makeMatrix = () => {
  const data = new Uint8Array(SIZE * SIZE)
  // Data modules at (8, 8) and (9, 8), outside the 7x7 locator zones.
  data[8 * SIZE + 8] = 1
  data[8 * SIZE + 9] = 1
  return data
}

const baseOptions = {
  foreground: '#000000',
  background: '#FFFFFF'
}

describe('qrToSvg', () => {
  it('draws square modules and square locators when configured', () => {
    const svg = qrToSvg(makeMatrix(), SIZE, SIZE, {
      ...baseOptions,
      moduleStyle: 'squares',
      locatorStyle: 'square'
    })

    expect(svg).not.toContain('<circle')
    expect(svg).toContain(
      '<rect x="120" y="120" width="10" height="10" fill="#000000"/>'
    )
    expect(svg).toContain(
      '<rect x="130" y="120" width="10" height="10" fill="#000000"/>'
    )
    expect(svg).toContain('width="70" height="70" rx="0"')
  })

  it('draws circular modules and rounded locators by default', () => {
    const svg = qrToSvg(makeMatrix(), SIZE, SIZE, {
      ...baseOptions,
      moduleStyle: 'circles',
      locatorStyle: 'rounded'
    })

    expect(svg).toContain('<circle cx="125" cy="125" r="4" fill="#000000"/>')
    expect(svg).toContain('<circle cx="135" cy="125" r="4" fill="#000000"/>')
    expect(svg).toContain('width="70" height="70" rx="10"')
  })

  it('keeps the center logo proportional to its natural aspect ratio', () => {
    const svg = qrToSvg(
      makeMatrix(),
      SIZE,
      SIZE,
      { ...baseOptions, moduleStyle: 'squares', locatorStyle: 'square' },
      { dataUrl: 'data:image/png;base64,AAAA', width: 40, height: 20 }
    )

    // total = 21 * 10 + 40 * 2 = 290; a 40x20 logo fits the 80x88 box as 80x40.
    expect(svg).toContain(
      '<image href="data:image/png;base64,AAAA" x="105" y="125" width="80" height="40" preserveAspectRatio="none"/>'
    )
    // The background cutout is snapped to module boundaries around the logo.
    expect(svg).toContain(
      '<rect x="100" y="120" width="90" height="50" fill="#FFFFFF"/>'
    )
  })

  it('omits the logo overlay when no logo is provided', () => {
    const svg = qrToSvg(makeMatrix(), SIZE, SIZE, {
      ...baseOptions,
      moduleStyle: 'circles',
      locatorStyle: 'rounded'
    })

    expect(svg).not.toContain('<image')
    // Full background + the three white locator rings.
    expect(svg.match(/fill="#FFFFFF"/g)).toHaveLength(4)
  })
})
