/**
 * Selection of rows in the wave window: which rows are selected and which one is the anchor.
 * Pure functions: each one returns a new selection. Screen state only; never saved in the session.
 */

export interface Selection {
  /** indexes of the selected rows */
  rows: ReadonlySet<number>
  /** row a Shift selection starts from; also the active row for actions that take one signal */
  anchor: number | null
  /** moving end of the last range (the row the arrow keys walk from); equals `anchor` outside a range */
  lead: number | null
}

export const EMPTY: Selection = { rows: new Set(), anchor: null, lead: null }

/** Plain click: select only `row`. */
export const click = (row: number): Selection => ({ rows: new Set([row]), anchor: row, lead: row })

/**
 * Ctrl+click: add `row` to the selection, or take it out when it is already there.
 * The anchor goes to an added row; when the anchor itself is taken out, it goes to the first row left.
 */
export function toggle(sel: Selection, row: number): Selection {
  const rows = new Set(sel.rows)
  if (!rows.delete(row)) {
    rows.add(row)
    return { rows, anchor: row, lead: row }
  }
  if (sel.anchor !== row && sel.anchor !== null) return { rows, anchor: sel.anchor, lead: sel.anchor }
  const first = rows.size ? Math.min(...rows) : null
  return { rows, anchor: first, lead: first }
}

/** Shift+click: select every row from the anchor to `row`, in either direction. Without an anchor, `row` becomes it. */
export function range(sel: Selection, row: number): Selection {
  const anchor = sel.anchor ?? row
  const rows = new Set<number>()
  for (let i = Math.min(anchor, row); i <= Math.max(anchor, row); i++) rows.add(i)
  return { rows, anchor, lead: row }
}

/** Ctrl+A: select the `count` rows of the list. The anchor stays where it was (first row when there was none). */
export function all(sel: Selection, count: number): Selection {
  if (!count) return EMPTY
  const anchor = sel.anchor !== null && sel.anchor < count ? sel.anchor : 0
  return { rows: new Set(Array.from({ length: count }, (_, i) => i)), anchor, lead: anchor }
}

/**
 * Arrow keys: walk `delta` rows (-1 up, +1 down) from the lead, inside a list of `count` rows.
 * With `extend` (Shift) the range from the anchor grows or shrinks; without it only the new row is selected.
 */
export function step(sel: Selection, delta: number, count: number, extend: boolean): Selection {
  if (sel.lead === null || !count) return sel
  const row = Math.max(0, Math.min(count - 1, sel.lead + delta))
  return extend ? range(sel, row) : click(row)
}

/**
 * Follow the rows after the list changed: `before` and `after` are the row keys of the old and
 * of the new list. Selected rows that no longer exist leave the selection.
 */
export function remap(sel: Selection, before: readonly string[], after: readonly string[]): Selection {
  if (!sel.rows.size) return EMPTY
  const index = new Map(after.map((key, i) => [key, i]))
  const at = (row: number | null) => (row === null ? null : index.get(before[row]) ?? null)
  const rows = new Set<number>()
  for (const r of sel.rows) {
    const i = at(r)
    if (i !== null) rows.add(i)
  }
  if (!rows.size) return EMPTY
  const anchor = at(sel.anchor) ?? Math.min(...rows)
  return { rows, anchor, lead: at(sel.lead) ?? anchor }
}
