import { describe, it, expect } from 'vitest'
import * as sel from '../../src/renderer/src/features/waveform/selection'

const rowsOf = (s: sel.Selection) => [...s.rows].sort((a, b) => a - b)

describe('wave selection', () => {
  it('replaces the selection on a plain click', () => {
    const s = sel.click(4)
    expect(rowsOf(s)).toEqual([4])
    expect(s.anchor).toBe(4)
    expect(rowsOf(sel.click(1))).toEqual([1])
    // a click after a multiple selection leaves only the clicked row
    expect(rowsOf(sel.click(2))).not.toContain(4)
  })
  it('adds a row with Ctrl+click and takes the same row out again', () => {
    const added = sel.toggle(sel.click(1), 3)
    expect(rowsOf(added)).toEqual([1, 3])
    expect(added.anchor).toBe(3)
    const removed = sel.toggle(added, 3)
    expect(rowsOf(removed)).toEqual([1])
    // the anchor was taken out: it goes to a row that is still selected
    expect(removed.anchor).toBe(1)
    expect(sel.toggle(removed, 1)).toEqual({ rows: new Set(), anchor: null, lead: null })
  })
  it('keeps the anchor when Ctrl+click takes out another row', () => {
    const s = sel.toggle(sel.toggle(sel.click(1), 3), 1)
    expect(rowsOf(s)).toEqual([3])
    expect(s.anchor).toBe(3)
  })
  it('selects the range from the anchor with Shift+click, in both directions', () => {
    const down = sel.range(sel.click(2), 5)
    expect(rowsOf(down)).toEqual([2, 3, 4, 5])
    expect(down.anchor).toBe(2)
    // a second Shift+click starts from the same anchor and replaces the first range
    const up = sel.range(down, 0)
    expect(rowsOf(up)).toEqual([0, 1, 2])
    expect(up.anchor).toBe(2)
    // without an anchor the clicked row becomes it
    expect(sel.range(sel.EMPTY, 3)).toEqual(sel.click(3))
  })
  it('selects every row and keeps the anchor', () => {
    const s = sel.all(sel.click(2), 4)
    expect(rowsOf(s)).toEqual([0, 1, 2, 3])
    expect(s.anchor).toBe(2)
    expect(sel.all(sel.EMPTY, 3).anchor).toBe(0)
    expect(sel.all(sel.click(1), 0)).toBe(sel.EMPTY)
  })
  it('walks with the arrows and extends or shrinks the range with Shift', () => {
    expect(sel.step(sel.click(2), 1, 5, false)).toEqual(sel.click(3))
    expect(sel.step(sel.click(0), -1, 5, false)).toEqual(sel.click(0))
    expect(sel.step(sel.click(4), 1, 5, false)).toEqual(sel.click(4))
    const two = sel.step(sel.step(sel.click(2), 1, 5, true), 1, 5, true)
    expect(rowsOf(two)).toEqual([2, 3, 4])
    expect(two.anchor).toBe(2)
    expect(rowsOf(sel.step(two, -1, 5, true))).toEqual([2, 3])
    // a plain arrow after a range leaves one row, next to the moving end
    expect(sel.step(two, -1, 5, false)).toEqual(sel.click(3))
    expect(sel.step(sel.EMPTY, 1, 5, false)).toBe(sel.EMPTY)
  })
  it('follows the rows when the list changes', () => {
    const s = sel.toggle(sel.click(0), 2)
    // rows a and c selected; c is the anchor. b is removed and the rest is reordered
    const moved = sel.remap(s, ['a', 'b', 'c'], ['c', 'x', 'a'])
    expect(rowsOf(moved)).toEqual([0, 2])
    expect(moved.anchor).toBe(0)
    // the anchor row is gone: the first selected row takes its place
    const lost = sel.remap(s, ['a', 'b', 'c'], ['b', 'a'])
    expect(rowsOf(lost)).toEqual([1])
    expect(lost.anchor).toBe(1)
    expect(sel.remap(s, ['a', 'b', 'c'], ['b'])).toBe(sel.EMPTY)
  })
})
