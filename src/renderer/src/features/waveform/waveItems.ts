/**
 * The list shown in the wave window (`WaveItem[]`: signals, dividers and groups of them, saved in
 * the session), the rows derived from it and their vertical positions. Pure functions: every
 * change returns a new list. Does not paint anything.
 *
 * Items are addressed by `wi`, their index counting a group and then the items inside it (closed
 * or not). Without groups it is the plain index in the list.
 */
import { defaultRadix, formatValue, type Radix } from '@shared/waveform/radix'
import { valueAt, type VcdData, type VcdSignal } from '@shared/waveform/vcd'
import { DEFAULT_WAVE_COLOR, type WaveColor } from './theme'

/** Height of the row of a signal: `tall` is twice `normal`. */
export type RowHeight = 'normal' | 'tall'

export interface SignalItem {
  kind: 'signal'
  /** full signal path, e.g. /tb/uut/clk */
  key: string
  radix: Radix
  /** bus expanded into one row per bit (ModelSim "+") */
  expanded?: boolean
  /** color of the trace; absent = the default color (never stored as `green`) */
  color?: WaveColor
  /** height of the row; absent = `normal` (never stored as `normal`) */
  height?: RowHeight
}

/** Display properties of a signal that can be set together; an absent one is left as it is. */
export type SignalStyle = Partial<Pick<SignalItem, 'radix' | 'color' | 'height'>>

/** A labelled line that separates groups of signals (ModelSim `add wave -divider`). */
export interface DividerItem {
  kind: 'divider'
  /** unique text generated when the divider is created; never changes */
  id: string
  label: string
}

/** An item that can be inside a group. */
export type LeafItem = SignalItem | DividerItem

/** A named set of signals and dividers that opens and closes (ModelSim `add wave -group`). Groups do not nest. */
export interface GroupItem {
  kind: 'group'
  /** unique text generated when the group is created; never changes */
  id: string
  name: string
  /** closed: the rows of its items are not shown */
  collapsed: boolean
  items: LeafItem[]
}

export type WaveItem = LeafItem | GroupItem

/** Row of a signal item, or of one bit of an expanded bus (`bit` set). */
export interface SignalRow {
  kind: 'signal'
  key: string
  radix: Radix
  sig?: VcdSignal
  /** index of the item (see the top of this file) */
  wi: number
  bit: number | null
  expanded?: boolean
  /** color of the item; the rows of its bits have the same */
  color?: WaveColor
  /** height of the item; the rows of its bits are always `normal` */
  height?: RowHeight
  /** id of the group the item is in; absent at the top level */
  group?: string
}

/** Row of a divider. `sig` and `bit` are declared empty so that code about signals can skip it unnarrowed. */
export interface DividerRow {
  kind: 'divider'
  /** unique among rows: `divider:<id>` (signal keys start with `/`) */
  key: string
  label: string
  /** index of the item (see the top of this file) */
  wi: number
  sig?: undefined
  bit: null
  /** id of the group the item is in; absent at the top level */
  group?: string
}

/** Header row of a group. `sig` and `bit` are declared empty for the same reason as in `DividerRow`. */
export interface GroupRow {
  kind: 'group'
  /** unique among rows: `group:<id>` */
  key: string
  id: string
  name: string
  collapsed: boolean
  /** how many signals the group has */
  count: number
  /** index of the item (see the top of this file) */
  wi: number
  sig?: undefined
  bit: null
  group?: undefined
}

/** A displayed row. */
export type Row = SignalRow | DividerRow | GroupRow

/** Height in CSS pixels of a row, except the row of a `tall` signal. */
export const ROW_H = 24

/** Height in CSS pixels of the row of a signal, by the `height` of its item. */
export const ROW_HEIGHTS: Record<RowHeight, number> = { normal: ROW_H, tall: 2 * ROW_H }

/** Vertical position of each row (CSS pixels from the top of the list) and the height of them all. */
export interface RowLayout {
  rows: { top: number; height: number }[]
  height: number
}

export const signalKey = (s: VcdSignal) => '/' + s.scope.concat(s.name).join('/')

export const isBus = (s: VcdSignal | undefined) => !!s && s.width > 1 && s.kind !== 'real'

export const newItem = (s: VcdSignal): SignalItem => ({ kind: 'signal', key: signalKey(s), radix: defaultRadix(s.width) })

const freshId = (prefix: string) => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

/** Create a divider with a fresh id. */
export const newDivider = (label: string): DividerItem => ({ kind: 'divider', id: freshId('d'), label })

/** Create an open group with a fresh id. */
export const newGroup = (name: string, items: LeafItem[] = []): GroupItem => ({ kind: 'group', id: freshId('g'), name, collapsed: false, items })

/** An item and the group it is in (null at the top level). */
interface Entry {
  item: WaveItem
  parent: GroupItem | null
}

/** Every item in `wi` order: each group is followed by its items. */
function flatten(items: WaveItem[]): Entry[] {
  const out: Entry[] = []
  for (const w of items) {
    out.push({ item: w, parent: null })
    if (w.kind === 'group') for (const c of w.items) out.push({ item: c, parent: w })
  }
  return out
}

/** The item of index `wi`, at the top level or inside a group. */
export const itemAt = (items: WaveItem[], wi: number): WaveItem | undefined => flatten(items)[wi]?.item

/** Replace every signal and divider, in or out of a group, by `fn(item, wi)`. */
function mapLeaves(items: WaveItem[], fn: (w: LeafItem, wi: number) => LeafItem): WaveItem[] {
  let wi = 0
  return items.map((w) => {
    if (w.kind !== 'group') return fn(w, wi++)
    wi++
    return { ...w, items: w.items.map((c) => fn(c, wi++)) }
  })
}

/** Keep the items `keep(item, wi)` accepts. A refused group goes with everything in it. */
function filterItems(items: WaveItem[], keep: (w: WaveItem, wi: number) => boolean): WaveItem[] {
  let wi = 0
  const out: WaveItem[] = []
  for (const w of items) {
    const kept = keep(w, wi++)
    if (w.kind !== 'group') {
      if (kept) out.push(w)
      continue
    }
    const inner = w.items.filter((c) => keep(c, wi++))
    if (kept) out.push(inner.length === w.items.length ? w : { ...w, items: inner })
  }
  return out
}

/** Where `rebuild` puts the new items: beside an item (in the same level as it) or at the end of a group. */
type Place = { before: WaveItem } | { after: WaveItem } | { into: GroupItem } | null

/** The list without the items in `gone` (taken from any level) and with `added` at `place`. */
function rebuild(items: WaveItem[], gone: ReadonlySet<WaveItem>, place: Place, added: WaveItem[]): WaveItem[] {
  const pass = (list: WaveItem[]): WaveItem[] =>
    list.flatMap((w) => {
      let self: WaveItem[] = []
      if (!gone.has(w)) {
        if (w.kind !== 'group') self = [w]
        else {
          const inner = pass(w.items)
          // only signals and dividers are ever placed inside a group (see the callers)
          self = [{ ...w, items: (place && 'into' in place && place.into === w ? [...inner, ...added] : inner) as LeafItem[] }]
        }
      }
      if (place && 'before' in place && place.before === w) return [...added, ...self]
      if (place && 'after' in place && place.after === w) return [...self, ...added]
      return self
    })
  return pass(items)
}

const bitCache = new WeakMap<VcdSignal, Map<number, VcdSignal>>()

/**
 * Scalar signal for bit `b` (b = 0 is the rightmost bit) of a vector. Cached per signal.
 * Its `changes` are built from the whole vector only when first read (painting the row, value at
 * the cursor, search) and kept from then on: the bits of an expanded vector that are never shown cost nothing.
 */
export function bitSignal(sig: VcdSignal, b: number): VcdSignal {
  let m = bitCache.get(sig)
  if (!m) bitCache.set(sig, (m = new Map()))
  let out = m.get(b)
  if (!out) {
    out = {
      ...sig,
      name: `${sig.name}(${b})`,
      width: 1,
      get changes() {
        const changes: VcdSignal['changes'] = []
        for (const c of sig.changes) {
          const v = c.v[c.v.length - 1 - b] ?? c.v[0]
          if (!changes.length || changes[changes.length - 1].v !== v) changes.push({ t: c.t, v })
        }
        // replace the getter by the list, so the vector is scanned once
        Object.defineProperty(this, 'changes', { value: changes, enumerable: true, writable: true, configurable: true })
        return changes
      }
    }
    m.set(b, out)
  }
  return out
}

export function indexSignals(data: VcdData | null): Map<string, VcdSignal> {
  const m = new Map<string, VcdSignal>()
  data?.signals.forEach((s) => m.set(signalKey(s), s))
  return m
}

/**
 * Rows to display: one per divider; each signal, followed by its bits (MSB first) when expanded;
 * one header per group, followed by the rows of its items unless it is closed.
 */
export function buildRows(items: WaveItem[], byKey: Map<string, VcdSignal>): Row[] {
  const out: Row[] = []
  let wi = 0
  const push = (w: LeafItem, group?: string) => {
    const at = { wi: wi++, ...(group !== undefined && { group }) }
    if (w.kind === 'divider') {
      out.push({ kind: 'divider', key: `divider:${w.id}`, label: w.label, bit: null, ...at })
      return
    }
    const sig = byKey.get(w.key)
    out.push({ ...w, sig, bit: null, ...at })
    if (w.expanded && sig && isBus(sig))
      for (let b = sig.width - 1; b >= 0; b--)
        out.push({ kind: 'signal', key: `${w.key}(${b})`, radix: 'bin', sig: bitSignal(sig, b), bit: b, ...(w.color && { color: w.color }), ...at })
  }
  for (const w of items) {
    if (w.kind !== 'group') {
      push(w)
      continue
    }
    const count = w.items.filter((c) => c.kind === 'signal').length
    out.push({ kind: 'group', key: `group:${w.id}`, id: w.id, name: w.name, collapsed: w.collapsed, count, wi: wi++, bit: null })
    // the items of a closed group keep their indexes
    if (w.collapsed) wi += w.items.length
    else for (const c of w.items) push(c, w.id)
  }
  return out
}

/** Position of every row, top to bottom. The row of a `tall` signal is twice as high as the others. */
export function rowLayout(rows: Row[]): RowLayout {
  let top = 0
  const out = rows.map((r) => {
    // read through the table so that an unknown height (e.g. a session file edited by hand) counts as normal
    const row = { top, height: (r.kind === 'signal' && r.height && ROW_HEIGHTS[r.height]) || ROW_H }
    top += row.height
    return row
  })
  return { rows: out, height: top }
}

/** Index of the row at vertical coordinate `y` (CSS pixels from the top of the list), or -1 outside the rows. */
export function rowAt(layout: RowLayout, y: number): number {
  if (y < 0 || y >= layout.height) return -1
  let lo = 0
  let hi = layout.rows.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (layout.rows[mid].top <= y) lo = mid
    else hi = mid - 1
  }
  return lo
}

/** Name of a row as the list shows it: the last part of the path of a signal, `(n)` for bit n of a bus, the label of a divider, the name of a group. */
export function rowName(row: Row): string {
  if (row.kind === 'divider') return row.label
  if (row.kind === 'group') return row.name
  return row.bit !== null ? `(${row.bit})` : row.key.slice(row.key.lastIndexOf('/') + 1)
}

/**
 * Value of a row at time `t` (VCD units) as the value column shows it: a bus in the radix of its
 * row, a single bit or a real as it is. Empty for a divider, a group, a signal that is not in the
 * waveform, a time before its first value, and when there is no time (`t` = null).
 */
export function rowValueText(row: Row, t: number | null): string {
  if (row.kind !== 'signal' || !row.sig || t === null) return ''
  return signalValueText(row.sig, row.radix, t)
}

/**
 * Value of a signal at time `t` (VCD units): a bus in `radix`, a single bit or a real as it is.
 * Empty before its first value.
 */
export function signalValueText(sig: VcdSignal, radix: Radix, t: number): string {
  const v = valueAt(sig, t)
  if (v === undefined) return ''
  return sig.width === 1 || sig.kind === 'real' ? v.toUpperCase() : formatValue(v, radix)
}

/**
 * Index of the first signal row after row `from` whose name, as shown in the list (the last part
 * of its path), contains `query`, case ignored. The search wraps around the end of the list, so
 * it comes back to `from` when that is the only match; `from` = -1 starts at the top. Rows of
 * single bits, dividers and groups are skipped. Returns -1 when no row matches or `query` is empty.
 */
export function findRowByName(rows: Row[], query: string, from: number): number {
  const q = query.trim().toLowerCase()
  if (!q) return -1
  for (let n = 1; n <= rows.length; n++) {
    const i = (from + n) % rows.length
    const r = rows[i]
    if (r.kind === 'signal' && r.bit === null && r.key.slice(r.key.lastIndexOf('/') + 1).toLowerCase().includes(q)) return i
  }
  return -1
}

/**
 * Items after loading new data: keep the dividers, the groups and the signals that still exist
 * (a group only loses the signals that are gone); if no signal is left, add every signal of the
 * top instance ("add wave *"), or the first 50 signals.
 */
export function itemsForData(items: WaveItem[], data: VcdData, top?: string): WaveItem[] {
  const keys = new Set(data.signals.map(signalKey))
  const kept = filterItems(items, (w) => w.kind !== 'signal' || keys.has(w.key))
  if (flatten(kept).some((e) => e.item.kind === 'signal')) return kept
  const scopeName = top ?? data.signals.find((s) => s.scope.length)?.scope[0]
  const sigs = data.signals.filter((s) => s.scope.length === 1 && s.scope[0] === scopeName)
  return [...kept, ...(sigs.length ? sigs : data.signals.slice(0, 50)).map(newItem)]
}

/**
 * Append signals that are not in the list yet, at the top level or in a group. The rest stays where it is.
 * With `style`, every signal of `sigs` gets it, the ones that were already in the list included
 * (`add wave -radix hex -color cyan <pattern>`).
 */
export function addSignals(items: WaveItem[], sigs: VcdSignal[], style: SignalStyle = {}): WaveItem[] {
  const have = new Set(flatten(items).flatMap((e) => (e.item.kind === 'signal' ? [e.item.key] : [])))
  const add = sigs.filter((s) => !have.has(signalKey(s))).map(newItem)
  const next = add.length ? [...items, ...add] : items
  if (!Object.values(style).some((v) => v !== undefined)) return next
  const keys = new Set(sigs.map(signalKey))
  return mapLeaves(next, (w) => (w.kind === 'signal' && keys.has(w.key) ? withStyle(w, style) : w))
}

/**
 * Insert the signals that are not in the list yet, in the order given, before item `at` and in the
 * level that item is in (inside its group, or beside a group header); without `at`, or when there
 * is no such item, at the end of the list. Signals already in the list stay where they are.
 */
export function insertSignals(items: WaveItem[], sigs: VcdSignal[], at?: number): WaveItem[] {
  const have = new Set(flatten(items).flatMap((e) => (e.item.kind === 'signal' ? [e.item.key] : [])))
  const add: SignalItem[] = []
  for (const s of sigs) {
    if (have.has(signalKey(s))) continue
    have.add(signalKey(s))
    add.push(newItem(s))
  }
  if (!add.length) return items
  const target = at === undefined ? undefined : itemAt(items, at)
  return target ? rebuild(items, new Set(), { before: target }, add) : [...items, ...add]
}

/** Signals matching a ModelSim pattern: `*`, `clk`, `/tb/uut/*` (relative patterns are under /top/). */
export function matchSignals(pattern: string, top: string, signals: VcdSignal[]): VcdSignal[] {
  const full = pattern.startsWith('/') ? pattern : `/${top}/${pattern}`
  const re = new RegExp(
    '^' +
      full
        .split('*')
        .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
        .join('[^/]*') +
      '$',
    'i'
  )
  return signals.filter((s) => re.test(signalKey(s)))
}

/** Insert a new divider before item `at`, in the level that item is in; without `at`, at the end of the list. */
export function insertDivider(items: WaveItem[], label: string, at?: number): WaveItem[] {
  const target = at === undefined ? undefined : itemAt(items, at)
  return target ? rebuild(items, new Set(), { before: target }, [newDivider(label)]) : [...items, newDivider(label)]
}

/** Append a new divider to the first group called `name`, created at the end of the list when there is none (`add wave -group <name> -divider <label>`). */
export function addDividerToGroup(items: WaveItem[], name: string, label: string): WaveItem[] {
  const group = items.find((w): w is GroupItem => w.kind === 'group' && w.name === name)
  if (!group) return [...items, newGroup(name, [newDivider(label)])]
  return items.map((w) => (w === group ? { ...group, items: [...group.items, newDivider(label)] } : w))
}

/** Change the label of the divider with this `id`. */
export const renameDivider = (items: WaveItem[], id: string, label: string): WaveItem[] =>
  mapLeaves(items, (w) => (w.kind === 'divider' && w.id === id ? { ...w, label } : w))

/** The signal with the properties present in `style` changed. A default color or height is stored as absent. */
function withStyle(w: SignalItem, style: SignalStyle): SignalItem {
  const out = { ...w }
  if (style.radix !== undefined) out.radix = style.radix
  if (style.color !== undefined) out.color = style.color
  if (style.height !== undefined) out.height = style.height
  if (out.color === DEFAULT_WAVE_COLOR) delete out.color
  if (out.height === 'normal') delete out.height
  return out
}

/** Set display properties (radix, color, height) of the signals at the indexes `wis`; dividers and group headers among them are left untouched. */
export function styleItems(items: WaveItem[], wis: Iterable<number>, style: SignalStyle): WaveItem[] {
  const picked = new Set(wis)
  return mapLeaves(items, (w, j) => (picked.has(j) && w.kind === 'signal' ? withStyle(w, style) : w))
}

// radix and expansion belong to signals: these three leave dividers and group headers untouched
export const setRadix = (items: WaveItem[], wi: number, radix: Radix): WaveItem[] =>
  mapLeaves(items, (w, j) => (j === wi && w.kind === 'signal' ? { ...w, radix } : w))
export const setRadixAll = (items: WaveItem[], radix: Radix): WaveItem[] => mapLeaves(items, (w) => (w.kind === 'signal' ? { ...w, radix } : w))
export const toggleExpand = (items: WaveItem[], wi: number): WaveItem[] =>
  mapLeaves(items, (w, j) => (j === wi && w.kind === 'signal' ? { ...w, expanded: !w.expanded } : w))

/** Remove the item of index `wi`; a group goes with its items. */
export const removeItem = (items: WaveItem[], wi: number) => removeItems(items, [wi])

/** Remove the items at the indexes `wis`; a group goes with its items. */
export function removeItems(items: WaveItem[], wis: Iterable<number>): WaveItem[] {
  const gone = new Set(wis)
  return filterItems(items, (_, j) => !gone.has(j))
}

/** Move the item of index `from` to where item `to` is: `moveItems` with one item. */
export const moveItem = (items: WaveItem[], from: number, to: number): WaveItem[] => moveItems(items, [from], to)

/**
 * Move the items at the indexes `from` together to where item `to` is, keeping the order they
 * had among themselves. They land after `to` when the first of them came from above it and
 * before `to` otherwise. Nothing moves when `to` is one of them.
 *
 * The level follows the target: dropped on an item of a group they go into that group, dropped on
 * a top-level item (a group header included) they go to the top level. A group moves whole, and
 * only at the top level: dropped on an item of another group, it lands beside that group.
 * The header of an empty group takes signals and dividers into the group.
 */
export function moveItems(items: WaveItem[], from: Iterable<number>, to: number): WaveItem[] {
  const flat = flatten(items)
  const picked = new Set<WaveItem>()
  for (const i of from) if (flat[i]) picked.add(flat[i].item)
  let target = flat[to]
  if (!picked.size || !target) return items
  // the items of a moved group go with it, not one by one
  const moving = flat.filter((e) => picked.has(e.item) && !(e.parent && picked.has(e.parent)))
  const withGroup = moving.some((e) => e.item.kind === 'group')
  if (withGroup && target.parent) target = { item: target.parent, parent: null }
  if (picked.has(target.item)) return items
  const moved = moving.map((e) => e.item)
  const index = (w: WaveItem) => flat.findIndex((e) => e.item === w)
  const place: Place =
    target.item.kind === 'group' && !target.item.items.length && !withGroup
      ? { into: target.item }
      : index(moved[0]) < index(target.item)
        ? { after: target.item }
        : { before: target.item }
  return rebuild(items, new Set(moved), place, moved)
}

/**
 * Gather the signals and dividers at the indexes `selected` into a new group called `name`, in the
 * order they had. The group takes the place of the first of them (before its group, when it was in
 * one). Selected groups are left alone; with nothing to gather, the list comes back unchanged.
 */
export function groupItems(items: WaveItem[], selected: Iterable<number>, name: string): WaveItem[] {
  const picked = new Set(selected)
  const moving = flatten(items).filter((e, i) => picked.has(i) && e.item.kind !== 'group')
  if (!moving.length) return items
  const leaves = moving.map((e) => e.item as LeafItem)
  return rebuild(items, new Set<WaveItem>(leaves), { before: moving[0].parent ?? moving[0].item }, [newGroup(name, leaves)])
}

/** Dissolve the group `id`: its items go to the top level, where the group was. */
export const ungroup = (items: WaveItem[], id: string): WaveItem[] => items.flatMap((w) => (w.kind === 'group' && w.id === id ? w.items : [w]))

/** Open the group `id` when it is closed, close it when it is open. */
export const toggleGroup = (items: WaveItem[], id: string): WaveItem[] =>
  items.map((w) => (w.kind === 'group' && w.id === id ? { ...w, collapsed: !w.collapsed } : w))

/** Change the name of the group `id`. */
export const renameGroup = (items: WaveItem[], id: string, name: string): WaveItem[] =>
  items.map((w) => (w.kind === 'group' && w.id === id ? { ...w, name } : w))

/**
 * Put signals in the group called `name`, created at the end of the list when there is none
 * (`add wave -group`). A signal already in the list moves into the group keeping its radix; one
 * already in that group stays where it is.
 */
export function addToGroup(items: WaveItem[], name: string, sigs: VcdSignal[]): WaveItem[] {
  const group = items.find((w): w is GroupItem => w.kind === 'group' && w.name === name)
  const have = new Map<string, Entry>()
  for (const e of flatten(items)) if (e.item.kind === 'signal') have.set(e.item.key, e)
  const gone = new Set<WaveItem>()
  const add = new Map<string, LeafItem>()
  for (const s of sigs) {
    const key = signalKey(s)
    const e = have.get(key)
    if (add.has(key) || (e && group && e.parent === group)) continue
    if (e) gone.add(e.item)
    add.set(key, e ? (e.item as SignalItem) : newItem(s))
  }
  if (!add.size) return items
  return group ? rebuild(items, gone, { into: group }, [...add.values()]) : [...rebuild(items, gone, null, []), newGroup(name, [...add.values()])]
}
