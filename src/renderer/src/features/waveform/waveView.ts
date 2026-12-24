/**
 * Horizontal view, cursors and vertical scroll of the wave window, kept outside React so that
 * moving them repaints the canvas without re-rendering the component tree. It only stores and
 * notifies: the view maths stays in `timeAxis.ts`, the cursor operations in `cursors.ts`, and
 * nothing here touches React or the DOM.
 */
import type { Cursor } from './cursors'
import type { View } from './timeAxis'

export interface WaveViewState {
  view: View
  /** every cursor, in creation order */
  cursors: Cursor[]
  /** id of the cursor that clicks and ←/→ move and the value column reads; null = there is no cursor */
  activeCursor: string | null
  /** vertical scroll of the signal list, in CSS pixels */
  scrollTop: number
}

export interface WaveView {
  /** Current state. The object and its fields are replaced, never mutated, so they can be compared by identity. */
  get(): WaveViewState
  /** Replace the given fields and notify the subscribers; does nothing when no value changes. */
  set(partial: Partial<WaveViewState>): void
  /** Call `fn` after every change; returns the function that removes the subscription. */
  subscribe(fn: () => void): () => void
}

/** Create a store with the default view (1 unit per pixel from time 0), no cursors and no scroll. */
export function createWaveView(): WaveView {
  let state: WaveViewState = { view: { start: 0, scale: 1 }, cursors: [], activeCursor: null, scrollTop: 0 }
  const listeners = new Set<() => void>()
  return {
    get: () => state,
    set(partial) {
      const next = { ...state, ...partial }
      // the functions of `cursors.ts` return the same list when nothing changes, so identity is enough
      if (next.view === state.view && next.cursors === state.cursors && next.activeCursor === state.activeCursor && next.scrollTop === state.scrollTop) return
      state = next
      listeners.forEach((fn) => fn())
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    }
  }
}

/** The active cursor of `state`; undefined when there is none. */
export function activeCursorOf(state: WaveViewState): Cursor | undefined {
  return state.cursors.find((c) => c.id === state.activeCursor)
}
