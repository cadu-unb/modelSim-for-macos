import { describe, it, expect } from 'vitest'
import type { VcdSignal } from '@shared/waveform/vcd'
import { imageRows } from '../../src/renderer/src/features/waveform/exportImage'
import * as items from '../../src/renderer/src/features/waveform/waveItems'

const sig = (name: string, width: number, changes: [number, string][]): VcdSignal => ({
  id: name,
  name,
  scope: ['tb'],
  width,
  kind: 'reg',
  changes: changes.map(([t, v]) => ({ t, v }))
})
const clk = sig('clk', 1, [[0, '0'], [5, '1'], [10, '0']])
const count = sig('count', 4, [[0, '0000'], [10, '1010']])
const late = sig('late', 1, [[8, 'z']])
const byKey = items.indexSignals({ timescaleFs: 1e6, endTime: 20, signals: [clk, count, late] })
const signal = (key: string, radix: items.SignalItem['radix'], more: Partial<items.SignalItem> = {}): items.SignalItem => ({ kind: 'signal', key, radix, ...more })

describe('imageRows', () => {
  const waves = [signal('/tb/clk', 'bin'), signal('/tb/count', 'hex'), signal('/tb/late', 'bin')]
  const rows = items.buildRows(waves, byKey)
  const layout = items.rowLayout(rows)

  it('gives one entry per row with its name, its value at the cursor and a growing vertical position', () => {
    const out = imageRows(rows, layout, 12)
    expect(out).toHaveLength(3)
    expect(out.map((r) => r.name)).toEqual(['clk', 'count', 'late'])
    // a bus in the radix of its row; a single bit in upper case
    expect(out.map((r) => r.value)).toEqual(['0', 'A', 'Z'])
    expect(out.map((r) => r.top)).toEqual([0, items.ROW_H, 2 * items.ROW_H])
    expect(out[0].top).toBeLessThan(out[1].top)
    expect(out[1].top).toBeLessThan(out[2].top)
    expect(out.map((r) => r.index)).toEqual([0, 1, 2])
  })

  it('reads the values at the time of the cursor', () => {
    expect(imageRows(rows, layout, 6).map((r) => r.value)).toEqual(['1', '0', ''])
  })

  it('leaves the values empty without a cursor', () => {
    expect(imageRows(rows, layout, null).map((r) => r.value)).toEqual(['', '', ''])
  })

  it('names dividers, groups, bits and missing signals as the list does, without a value', () => {
    const list: items.WaveItem[] = [
      { kind: 'divider', id: 'd1', label: 'Clock' },
      { kind: 'group', id: 'g1', name: 'Data', collapsed: false, items: [signal('/tb/count', 'hex', { expanded: true, height: 'tall' })] },
      signal('/tb/gone', 'bin')
    ]
    const all = items.buildRows(list, byKey)
    const out = imageRows(all, items.rowLayout(all), 12)
    expect(out.map((r) => r.name)).toEqual(['Clock', 'Data', 'count', '(3)', '(2)', '(1)', '(0)', 'gone'])
    expect(out.map((r) => r.value)).toEqual(['', '', 'A', '1', '0', '1', '0', ''])
    // the tall row is twice as high and pushes the ones after it
    expect(out[2].height).toBe(2 * items.ROW_H)
    expect(out[3].top).toBe(out[2].top + 2 * items.ROW_H)
  })

  it('keeps only the rows inside the visible window, positioned from its top', () => {
    const out = imageRows(rows, layout, 12, items.ROW_H + 10, items.ROW_H)
    // the second row is cut at the top, the third at the bottom; the first is scrolled away
    expect(out.map((r) => r.name)).toEqual(['count', 'late'])
    expect(out.map((r) => r.top)).toEqual([-10, items.ROW_H - 10])
  })
})
