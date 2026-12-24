import { describe, it, expect } from 'vitest'
import { visibleSpans } from '@shared/waveform/spans'
import type { Change } from '@shared/waveform/vcd'

const changes = (list: [number, string][]): Change[] => list.map(([t, v]) => ({ t, v }))

describe('visibleSpans', () => {
  it('returns one stable span per change when they are far apart, the last one ending at `end`', () => {
    const spans = visibleSpans(changes([[0, '0'], [100, '1'], [200, 'x']]), 0, 300, 1, 300)
    expect(spans).toEqual([
      { x0: 0, x1: 100, v: '0' },
      { x0: 100, x1: 200, v: '1' },
      { x0: 200, x1: 300, v: 'x' }
    ])
  })

  it('scales the positions and ends the last span at `end`, before the end of the range', () => {
    const spans = visibleSpans(changes([[0, '0'], [100, '1']]), 0, 400, 2, 300)
    expect(spans).toEqual([
      { x0: 0, x1: 50, v: '0' },
      { x0: 50, x1: 150, v: '1' }
    ])
  })

  it('collapses changes closer than 2 screen points into one dense span', () => {
    // 100, 101 and 102 are 1 point apart; 200 is far from them
    const spans = visibleSpans(changes([[0, '0'], [100, '1'], [101, '0'], [102, '1'], [200, '0']]), 0, 300, 1, 300)
    expect(spans).toEqual([
      { x0: 0, x1: 100, v: '0' },
      { x0: 100, x1: 102, v: '1', dense: true },
      { x0: 102, x1: 200, v: '1' },
      { x0: 200, x1: 300, v: '0' }
    ])
  })

  it('starts with the value that holds at t0 and stops after t1, clamped to 2 points outside', () => {
    const spans = visibleSpans(changes([[0, 'a'], [50, 'b'], [150, 'c'], [500, 'd'], [900, 'e']]), 100, 300, 1, 1000)
    expect(spans).toEqual([
      { x0: -2, x1: 50, v: 'b' },
      { x0: 50, x1: 202, v: 'c' }
    ])
  })

  it('returns nothing for a signal without changes or whose first change is after the range', () => {
    expect(visibleSpans([], 0, 100, 1, 100)).toEqual([])
    expect(visibleSpans(changes([[500, '1']]), 0, 100, 1, 1000)).toEqual([])
  })

  it('is bounded by the width: 1,000,000 changes over 1,000 points give at most 2,000 spans, fast', () => {
    const many: Change[] = Array.from({ length: 1_000_000 }, (_, i) => ({ t: i, v: i % 2 ? '1' : '0' }))
    const start = performance.now()
    const spans = visibleSpans(many, 0, 1_000_000, 1000, 1_000_000)
    const ms = performance.now() - start
    expect(spans.length).toBeGreaterThan(0)
    expect(spans.length).toBeLessThanOrEqual(2000)
    expect(spans.every((s) => s.dense || s === spans[spans.length - 1])).toBe(true)
    expect(spans[spans.length - 1].x1).toBe(1000)
    expect(ms).toBeLessThan(200)
  })
})
