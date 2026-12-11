import { describe, it, expect } from 'vitest'
import { initialWindowSize } from '../../src/main/app/windowSize'

const DESIRED = { width: 1500, height: 940 }
const MINIMUM = { width: 900, height: 600 }

describe('initialWindowSize', () => {
  it('caps the size at 90% of the smallest work area', () => {
    const size = initialWindowSize(DESIRED, [{ width: 1366, height: 728 }, { width: 1920, height: 1040 }], MINIMUM)
    expect(size.width).toBeLessThanOrEqual(1229)
    expect(size.height).toBeLessThanOrEqual(655)
    expect(size.width).toBeGreaterThanOrEqual(MINIMUM.width)
    expect(size.height).toBeGreaterThanOrEqual(MINIMUM.height)
  })

  it('keeps the desired size on a large display', () => {
    expect(initialWindowSize(DESIRED, [{ width: 2560, height: 1400 }], MINIMUM)).toEqual(DESIRED)
  })

  it('does not go below the minimum when the display fits it', () => {
    // 90% of 950×640 is 855×576, below the 900×600 minimum that still fits the display
    expect(initialWindowSize(DESIRED, [{ width: 950, height: 640 }], MINIMUM)).toEqual(MINIMUM)
  })

  it('never exceeds a display smaller than the minimum', () => {
    expect(initialWindowSize(DESIRED, [{ width: 800, height: 500 }], MINIMUM)).toEqual({ width: 800, height: 500 })
  })

  it('returns the desired size when no display is reported', () => {
    expect(initialWindowSize(DESIRED, [], MINIMUM)).toEqual(DESIRED)
  })
})
