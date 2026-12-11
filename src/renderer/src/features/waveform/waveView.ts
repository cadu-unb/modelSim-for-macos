/**
 * Horizontal view, cursors and vertical scroll of the wave window, kept outside React so that
 * moving them repaints the canvas without re-rendering the component tree. It only stores and
 * notifies: the view maths stays in `timeAxis.ts` and nothing here touches React or the DOM.
 */
import type { View } from './timeAxis'

/** Times of cursors C1 and C2 in VCD units; null = not placed. */
export type Cursors = [number | null, number | null]

export interface WaveViewState {
  view: View
  cursors: Cursors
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
  let state: WaveViewState = { view: { start: 0, scale: 1 }, cursors: [null, null], scrollTop: 0 }
  const listeners = new Set<() => void>()
  return {
    get: () => state,
    set(partial) {
      const next = { ...state, ...partial }
      // a drag builds a new pair on every mouse move; keep the old one while the times are the same
      if (next.cursors[0] === state.cursors[0] && next.cursors[1] === state.cursors[1]) next.cursors = state.cursors
      if (next.view === state.view && next.cursors === state.cursors && next.scrollTop === state.scrollTop) return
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
