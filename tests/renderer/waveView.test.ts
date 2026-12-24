import { describe, it, expect, vi } from 'vitest'
import { addCursor, moveCursor } from '../../src/renderer/src/features/waveform/cursors'
import { activeCursorOf, createWaveView } from '../../src/renderer/src/features/waveform/waveView'

describe('waveView', () => {
  it('starts with the default view, no cursors and no scroll', () => {
    expect(createWaveView().get()).toEqual({ view: { start: 0, scale: 1 }, cursors: [], activeCursor: null, scrollTop: 0 })
  })

  it('set notifies every subscriber', () => {
    const store = createWaveView()
    const a = vi.fn()
    const b = vi.fn()
    store.subscribe(a)
    store.subscribe(b)
    store.set({ scrollTop: 40 })
    expect(store.get().scrollTop).toBe(40)
    expect(a).toHaveBeenCalledTimes(1)
    expect(b).toHaveBeenCalledTimes(1)
  })

  it('a removed subscriber is not called anymore', () => {
    const store = createWaveView()
    const kept = vi.fn()
    const removed = vi.fn()
    store.subscribe(kept)
    const unsubscribe = store.subscribe(removed)
    store.set({ scrollTop: 1 })
    unsubscribe()
    store.set({ scrollTop: 2 })
    expect(kept).toHaveBeenCalledTimes(2)
    expect(removed).toHaveBeenCalledTimes(1)
  })

  it('setting a cursor does not change view nor scrollTop', () => {
    const store = createWaveView()
    store.set({ view: { start: 10, scale: 2 }, scrollTop: 7 })
    const view = store.get().view
    const cursors = addCursor([], 25)
    store.set({ cursors, activeCursor: 'c1' })
    expect(store.get().cursors).toBe(cursors)
    expect(activeCursorOf(store.get())).toBe(cursors[0])
    expect(store.get().view).toBe(view)
    expect(store.get().scrollTop).toBe(7)
  })

  it('does not notify nor replace the state when nothing changes', () => {
    const store = createWaveView()
    store.set({ cursors: addCursor(addCursor([], 5), 9), activeCursor: 'c1', scrollTop: 3 })
    const before = store.get()
    const fn = vi.fn()
    store.subscribe(fn)
    // moving a cursor to where it already is gives back the same list
    store.set({ cursors: moveCursor(before.cursors, 'c1', 5) })
    store.set({ activeCursor: 'c1' })
    store.set({ scrollTop: 3 })
    store.set({ view: before.view })
    expect(fn).not.toHaveBeenCalled()
    expect(store.get()).toBe(before)
  })
})
