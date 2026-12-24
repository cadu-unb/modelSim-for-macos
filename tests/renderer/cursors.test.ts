import { describe, it, expect } from 'vitest'
import { addCursor, byTime, cursorNear, deltas, moveCursor, nearestCursor, removeCursor, renameCursor, toggleLock } from '../../src/renderer/src/features/waveform/cursors'

/** Cursors at the given times, created in that order: c1, c2, ... */
const at = (...times: number[]) => times.reduce(addCursor, [] as ReturnType<typeof addCursor>)

describe('cursors', () => {
  it('addCursor names them Cursor 1, Cursor 2 and creates them unlocked', () => {
    const list = at(10, 30)
    expect(list).toEqual([
      { id: 'c1', name: 'Cursor 1', t: 10, locked: false },
      { id: 'c2', name: 'Cursor 2', t: 30, locked: false }
    ])
  })

  it('addCursor does not repeat the id of a cursor still in the list', () => {
    const list = addCursor(removeCursor(at(1, 2, 3), 'c2'), 9)
    expect(list.map((c) => c.id)).toEqual(['c1', 'c3', 'c4'])
    expect(list[2].name).toBe('Cursor 4')
  })

  it('removeCursor and renameCursor change only the given cursor', () => {
    const list = at(10, 30)
    expect(removeCursor(list, 'c1').map((c) => c.id)).toEqual(['c2'])
    expect(removeCursor(list, 'nope')).toBe(list)
    expect(renameCursor(list, 'c2', 'Reset end')).toEqual([list[0], { ...list[1], name: 'Reset end' }])
    expect(renameCursor(list, 'c2', 'Cursor 2')).toBe(list)
  })

  it('moveCursor moves an unlocked cursor and does not change a locked one', () => {
    const list = at(10, 30)
    expect(moveCursor(list, 'c1', 25)[0].t).toBe(25)
    expect(moveCursor(list, 'c1', 10)).toBe(list)
    const locked = toggleLock(list, 'c1')
    expect(locked[0].locked).toBe(true)
    expect(moveCursor(locked, 'c1', 25)).toBe(locked)
    expect(moveCursor(toggleLock(locked, 'c1'), 'c1', 25)[0]).toEqual({ id: 'c1', name: 'Cursor 1', t: 25, locked: false })
  })

  it('deltas gives the differences between neighbours in time order, whatever the creation order', () => {
    const list = at(50, 10, 35)
    expect(byTime(list).map((c) => c.id)).toEqual(['c2', 'c3', 'c1'])
    expect(deltas(list)).toEqual([
      { from: 'c2', to: 'c3', dt: 25 },
      { from: 'c3', to: 'c1', dt: 15 }
    ])
    expect(deltas(at(7))).toEqual([])
    expect(deltas([])).toEqual([])
  })

  it('finds the nearest neighbour of a cursor and the cursor near a time', () => {
    const list = at(10, 100, 40)
    expect(nearestCursor(list, 'c3')?.id).toBe('c1')
    expect(nearestCursor(list, 'c2')?.id).toBe('c3')
    expect(nearestCursor(at(10), 'c1')).toBeUndefined()
    expect(cursorNear(list, 43, 4)?.id).toBe('c3')
    expect(cursorNear(list, 50, 4)).toBeUndefined()
  })
})
