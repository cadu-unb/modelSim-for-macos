/**
 * Cursors of the wave window as a list of named time marks. Pure functions: each one returns a
 * new list, or the same list when nothing changes, so callers can compare by identity. Which
 * cursor is the active one is kept by the caller (`waveView.ts`), not here.
 */

export interface Cursor {
  /** `c<n>`; `n` is one above the highest number in the list when the cursor was created */
  id: string
  name: string
  /** time in VCD units */
  t: number
  /** a locked cursor stays where it is until unlocked */
  locked: boolean
}

/** Time distance between two cursors that are neighbours in time. */
export interface CursorDelta {
  /** id of the earlier cursor */
  from: string
  /** id of the later cursor */
  to: string
  /** `to.t - from.t`, in VCD units; never negative */
  dt: number
}

const numberOf = (id: string) => Number(/^c(\d+)$/.exec(id)?.[1] ?? 0)

/** Append an unlocked cursor at time `t`, named `Cursor N`. */
export function addCursor(list: Cursor[], t: number): Cursor[] {
  const n = Math.max(0, ...list.map((c) => numberOf(c.id))) + 1
  return [...list, { id: `c${n}`, name: `Cursor ${n}`, t, locked: false }]
}

/** Take the cursor `id` out of the list. */
export function removeCursor(list: Cursor[], id: string): Cursor[] {
  return list.some((c) => c.id === id) ? list.filter((c) => c.id !== id) : list
}

/** Replace the cursor `id` by `change(cursor)`; the same list when `id` is unknown or `change` returns its argument. */
function update(list: Cursor[], id: string, change: (c: Cursor) => Cursor): Cursor[] {
  const i = list.findIndex((c) => c.id === id)
  if (i < 0) return list
  const next = change(list[i])
  return next === list[i] ? list : list.map((c, j) => (j === i ? next : c))
}

/** Give the cursor `id` a new name. */
export function renameCursor(list: Cursor[], id: string, name: string): Cursor[] {
  return update(list, id, (c) => (c.name === name ? c : { ...c, name }))
}

/** Move the cursor `id` to time `t`; a locked cursor does not move. */
export function moveCursor(list: Cursor[], id: string, t: number): Cursor[] {
  return update(list, id, (c) => (c.locked || c.t === t ? c : { ...c, t }))
}

/** Lock the cursor `id`, or unlock it when it is locked. */
export function toggleLock(list: Cursor[], id: string): Cursor[] {
  return update(list, id, (c) => ({ ...c, locked: !c.locked }))
}

/** The cursors ordered by time; cursors at the same time keep their creation order. */
export function byTime(list: Cursor[]): Cursor[] {
  return [...list].sort((a, b) => a.t - b.t)
}

/** Differences between cursors that are neighbours in time, earliest pair first. */
export function deltas(list: Cursor[]): CursorDelta[] {
  const sorted = byTime(list)
  return sorted.slice(1).map((c, i) => ({ from: sorted[i].id, to: c.id, dt: c.t - sorted[i].t }))
}

/** The cursor closest in time to the cursor `id`, other than itself; undefined when there is none. */
export function nearestCursor(list: Cursor[], id: string): Cursor | undefined {
  const self = list.find((c) => c.id === id)
  if (!self) return undefined
  let best: Cursor | undefined
  for (const c of list) if (c !== self && (!best || Math.abs(c.t - self.t) < Math.abs(best.t - self.t))) best = c
  return best
}

/** The cursor closest to time `t` among those within `tolerance` (VCD units) of it; undefined when none is. */
export function cursorNear(list: Cursor[], t: number, tolerance: number): Cursor | undefined {
  let best: Cursor | undefined
  for (const c of list) if (Math.abs(c.t - t) <= tolerance && (!best || Math.abs(c.t - t) < Math.abs(best.t - t))) best = c
  return best
}
