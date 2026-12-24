import { describe, it, expect } from 'vitest'
import type { VcdData, VcdSignal } from '@shared/waveform/vcd'
import { fitView, niceStep, revealTime, rulerStep, snapToEdge, zoomView } from '../../src/renderer/src/features/waveform/timeAxis'
import { resizeColumns } from '../../src/renderer/src/features/waveform/useColumnWidths'
import { buildScopes, currentScope, scopeKey, visibleScopes } from '../../src/renderer/src/features/waveform/scopes'
import * as items from '../../src/renderer/src/features/waveform/waveItems'

const sig = (scope: string[], name: string, width: number, changes: [number, string][]): VcdSignal => ({
  id: name,
  name,
  scope,
  width,
  kind: 'reg',
  changes: changes.map(([t, v]) => ({ t, v }))
})
const clk = sig(['tb'], 'clk', 1, [[0, '0'], [5, '1'], [10, '0'], [15, '1']])
const a = sig(['tb'], 'a', 2, [[0, '00'], [20, '01'], [30, '10']])
const q = sig(['tb', 'uut'], 'q', 1, [[0, 'U'], [7, '1']])
const item = (key: string, radix: items.SignalItem['radix'] = 'bin', expanded?: boolean): items.SignalItem =>
  expanded === undefined ? { kind: 'signal', key, radix } : { kind: 'signal', key, radix, expanded }
const divider: items.DividerItem = { kind: 'divider', id: 'd1', label: 'Clock' }
const data: VcdData = { timescaleFs: 1e6, endTime: 40, signals: [clk, a, q] }

describe('wave items', () => {
  it('defaults to the top instance signals with binary radix for small buses', () => {
    expect(items.itemsForData([], data, 'tb')).toEqual([item('/tb/clk'), item('/tb/a')])
    // existing items that still exist are kept
    expect(items.itemsForData([item('/tb/uut/q', 'hex'), item('/gone', 'hex')], data)).toEqual([item('/tb/uut/q', 'hex')])
  })
  it('expands a bus into one row per bit, MSB first', () => {
    const rows = items.buildRows([item('/tb/a', 'bin', true)], items.indexSignals(data))
    expect(rows.map((r) => r.key)).toEqual(['/tb/a', '/tb/a(1)', '/tb/a(0)'])
    expect(rows[2].sig!.changes).toEqual([{ t: 0, v: '0' }, { t: 20, v: '1' }, { t: 30, v: '0' }])
  })
  it('matches ModelSim patterns', () => {
    expect(items.matchSignals('*', 'tb', data.signals).map((s) => s.name)).toEqual(['clk', 'a'])
    expect(items.matchSignals('/tb/uut/*', 'tb', data.signals).map((s) => s.name)).toEqual(['q'])
  })
  it('adds, moves and removes without duplicates', () => {
    const list = items.addSignals([item('/tb/clk')], [clk, q])
    expect(list).toEqual([item('/tb/clk'), item('/tb/uut/q')])
    expect(items.moveItem(list, 1, 0)).toEqual([item('/tb/uut/q'), item('/tb/clk')])
    expect(items.removeItem(list, 0)).toEqual([item('/tb/uut/q')])
  })
  it('inserts signals at a given position without duplicating the ones already listed', () => {
    const list = [item('/tb/clk'), item('/tb/uut/q')]
    // before item 1; clk is already there and stays where it is
    expect(items.insertSignals(list, [a, clk], 1)).toEqual([item('/tb/clk'), item('/tb/a'), item('/tb/uut/q')])
    expect(items.insertSignals(list, [a], 0)).toEqual([item('/tb/a'), item('/tb/clk'), item('/tb/uut/q')])
    // no position, or one past the list: at the end
    expect(items.insertSignals(list, [a])).toEqual([...list, item('/tb/a')])
    expect(items.insertSignals(list, [a, a], 9)).toEqual([...list, item('/tb/a')])
    // nothing new: the same list
    expect(items.insertSignals(list, [clk, q], 0)).toBe(list)
    // on an item of a group, they go into the group
    const group: items.GroupItem = { kind: 'group', id: 'g1', name: 'G', collapsed: false, items: [item('/tb/clk')] }
    expect(items.insertSignals([group], [a, q], 1)).toEqual([{ ...group, items: [item('/tb/a'), item('/tb/uut/q'), item('/tb/clk')] }])
    expect(items.insertSignals([group], [a], 0)).toEqual([item('/tb/a'), group])
  })
  it('formats the value of a signal at a time', () => {
    expect(items.signalValueText(a, 'bin', 25)).toBe('01')
    expect(items.signalValueText(a, 'unsigned', 35)).toBe('2')
    expect(items.signalValueText(q, 'bin', 3)).toBe('U')
  })
  it('builds a row without signal for a divider', () => {
    const rows = items.buildRows([divider, item('/tb/clk')], items.indexSignals(data))
    expect(rows[0]).toEqual({ kind: 'divider', key: 'divider:d1', label: 'Clock', wi: 0, bit: null })
    expect(rows[0].sig).toBeUndefined()
    expect(rows[1].sig).toBe(clk)
  })
  it('keeps the dividers when the data changes', () => {
    const list = [divider, item('/tb/clk'), item('/gone')]
    expect(items.itemsForData(list, data, 'tb')).toEqual([divider, item('/tb/clk')])
    // no signal survives: the dividers stay and the default signals come after them
    expect(items.itemsForData([divider, item('/gone')], data, 'tb')).toEqual([divider, item('/tb/clk'), item('/tb/a')])
  })
  it('leaves dividers out of radix and expansion changes', () => {
    const list = [divider, item('/tb/a')]
    expect(items.setRadixAll(list, 'hex')).toEqual([divider, item('/tb/a', 'hex')])
    expect(items.setRadix(list, 0, 'hex')).toEqual(list)
    expect(items.toggleExpand(list, 0)).toEqual(list)
  })
  it('adds, inserts, renames, moves and removes dividers', () => {
    const list = items.insertDivider([item('/tb/clk'), item('/tb/a')], 'Data', 1)
    const added = list[1] as items.DividerItem
    expect(added).toMatchObject({ kind: 'divider', label: 'Data' })
    expect(items.insertDivider(list, 'End')[3]).toMatchObject({ kind: 'divider', label: 'End' })
    expect((items.insertDivider(list, 'Data')[3] as items.DividerItem).id).not.toBe(added.id)
    expect(items.renameDivider(list, added.id, 'Bus')[1]).toEqual({ ...added, label: 'Bus' })
    expect(items.moveItem(list, 1, 0)).toEqual([added, item('/tb/clk'), item('/tb/a')])
    expect(items.removeItem(list, 1)).toEqual([item('/tb/clk'), item('/tb/a')])
    // adding signals neither duplicates them nor touches the divider
    expect(items.addSignals(list, [clk, q])).toEqual([...list, item('/tb/uut/q')])
  })
  it('moves several items together, keeping the order among them', () => {
    const list = ['a', 'b', 'c', 'd', 'e', 'f'].map((k) => item('/tb/' + k))
    const keys = (l: items.WaveItem[]) => l.map((w) => (w.kind === 'signal' ? w.key.slice(4) : w.kind === 'divider' ? w.label : w.name)).join('')
    // three items that are not neighbours, dropped on the last one: they land after it
    expect(keys(items.moveItems(list, [4, 0, 2], 5))).toBe('bdface')
    // dropped on an item above all of them: they land before it
    expect(keys(items.moveItems(list, [1, 3, 5], 0))).toBe('bdface')
    // dropped between them
    expect(keys(items.moveItems(list, [0, 2, 5], 3))).toBe('bdacfe')
    // a divider moves with the signals
    expect(keys(items.moveItems([divider, ...list], [0, 2], 6))).toBe('acdefClockb')
    // one item behaves as moveItem; dropping on a moved item changes nothing
    expect(items.moveItems(list, [1], 0)).toEqual(items.moveItem(list, 1, 0))
    expect(items.moveItems(list, [0], 3)).toEqual(items.moveItem(list, 0, 3))
    expect(items.moveItems(list, [0, 2], 2)).toBe(list)
  })
  it('removes several items at once', () => {
    const list = [item('/tb/clk'), divider, item('/tb/a'), item('/tb/uut/q')]
    expect(items.removeItems(list, [0, 1, 3])).toEqual([item('/tb/a')])
    expect(items.removeItems(list, [])).toEqual(list)
  })
  it('groups the selected items where the first of them was, in their order', () => {
    const list = [item('/tb/clk'), divider, item('/tb/a'), item('/tb/uut/q')]
    const grouped = items.groupItems(list, [3, 1], 'Control')
    const g = grouped[1] as items.GroupItem
    expect(grouped).toEqual([item('/tb/clk'), { kind: 'group', id: g.id, name: 'Control', collapsed: false, items: [divider, item('/tb/uut/q')] }, item('/tb/a')])
    // groups do not nest: a selected group is left alone, and items taken from a group leave it
    const regrouped = items.groupItems(grouped, [1, 3, 4], 'Data')
    expect(regrouped.map((w) => (w.kind === 'group' ? w.name + w.items.length : w.kind))).toEqual(['signal', 'Data2', 'Control1'])
    expect(items.groupItems(grouped, [1], 'X')).toBe(grouped)
  })
  it('ungroups, renames and toggles a group', () => {
    const g: items.GroupItem = { kind: 'group', id: 'g1', name: 'Control', collapsed: false, items: [item('/tb/clk'), divider] }
    const list = [item('/tb/a'), g, item('/tb/uut/q')]
    expect(items.ungroup(list, 'g1')).toEqual([item('/tb/a'), item('/tb/clk'), divider, item('/tb/uut/q')])
    expect(items.ungroup(list, 'other')).toEqual(list)
    expect(items.renameGroup(list, 'g1', 'Clocks')[1]).toEqual({ ...g, name: 'Clocks' })
    expect(items.toggleGroup(list, 'g1')[1]).toEqual({ ...g, collapsed: true })
    expect(items.toggleGroup(items.toggleGroup(list, 'g1'), 'g1')).toEqual(list)
  })
  it('builds a header row per group and leaves out the items of a closed group', () => {
    const g: items.GroupItem = { kind: 'group', id: 'g1', name: 'Control', collapsed: false, items: [item('/tb/clk'), divider, item('/tb/a', 'bin', true)] }
    const byKey = items.indexSignals(data)
    const open = items.buildRows([g, item('/tb/uut/q')], byKey)
    expect(open.map((r) => r.key)).toEqual(['group:g1', '/tb/clk', 'divider:d1', '/tb/a', '/tb/a(1)', '/tb/a(0)', '/tb/uut/q'])
    expect(open[0]).toEqual({ kind: 'group', key: 'group:g1', id: 'g1', name: 'Control', collapsed: false, count: 2, wi: 0, bit: null })
    // each row knows its group and its item index, which counts the header and the items inside
    expect(open.map((r) => r.group)).toEqual([undefined, 'g1', 'g1', 'g1', 'g1', 'g1', undefined])
    expect(open.map((r) => r.wi)).toEqual([0, 1, 2, 3, 3, 3, 4])
    const closed = items.buildRows([{ ...g, collapsed: true }, item('/tb/uut/q')], byKey)
    expect(closed.map((r) => r.key)).toEqual(['group:g1', '/tb/uut/q'])
    expect(closed.map((r) => r.wi)).toEqual([0, 4])
  })
  it('keeps a group when the data changes and takes out of it only the signals that are gone', () => {
    const g: items.GroupItem = { kind: 'group', id: 'g1', name: 'Control', collapsed: true, items: [item('/tb/clk', 'hex'), item('/gone'), divider] }
    expect(items.itemsForData([g, item('/gone2')], data, 'tb')).toEqual([{ ...g, items: [item('/tb/clk', 'hex'), divider] }])
    // no signal survives anywhere: the group stays, empty, and the default signals come after it
    const empty = { ...g, items: [item('/gone')] }
    expect(items.itemsForData([empty], data, 'tb')).toEqual([{ ...g, items: [] }, item('/tb/clk'), item('/tb/a')])
  })
  it('walks into the groups to add, change the radix, expand, remove and insert', () => {
    const g: items.GroupItem = { kind: 'group', id: 'g1', name: 'Control', collapsed: false, items: [item('/tb/clk'), item('/tb/a')] }
    const list = [g, item('/tb/uut/q')]
    expect(items.addSignals(list, [clk, a, q])).toBe(list)
    expect(items.setRadixAll(list, 'hex')).toEqual([{ ...g, items: [item('/tb/clk', 'hex'), item('/tb/a', 'hex')] }, item('/tb/uut/q', 'hex')])
    expect(items.setRadix(list, 2, 'hex')).toEqual([{ ...g, items: [item('/tb/clk'), item('/tb/a', 'hex')] }, item('/tb/uut/q')])
    expect(items.toggleExpand(list, 2)).toEqual([{ ...g, items: [item('/tb/clk'), item('/tb/a', 'bin', true)] }, item('/tb/uut/q')])
    expect(items.itemAt(list, 2)).toEqual(item('/tb/a'))
    // an item of the group; the group with everything in it
    expect(items.removeItem(list, 1)).toEqual([{ ...g, items: [item('/tb/a')] }, item('/tb/uut/q')])
    expect(items.removeItem(list, 0)).toEqual([item('/tb/uut/q')])
    expect(items.removeItems(list, [2, 3])).toEqual([{ ...g, items: [item('/tb/clk')] }])
    // a divider inserted before an item of the group goes into the group
    const withDivider = items.insertDivider(list, 'Data', 2)[0] as items.GroupItem
    expect(withDivider.items.map((w) => w.kind)).toEqual(['signal', 'divider', 'signal'])
    expect(items.renameDivider([withDivider], (withDivider.items[1] as items.DividerItem).id, 'Bus')).toEqual([
      { ...withDivider, items: [withDivider.items[0], { ...withDivider.items[1], label: 'Bus' }, withDivider.items[2]] }
    ])
  })
  it('moves items into and out of a group, and a group as a whole', () => {
    const g: items.GroupItem = { kind: 'group', id: 'g1', name: 'G', collapsed: false, items: [item('/tb/b'), item('/tb/c')] }
    // indexes: a 0, G 1, b 2, c 3, d 4
    const list = [item('/tb/a'), g, item('/tb/d')]
    const show = (l: items.WaveItem[]): string =>
      l.map((w) => (w.kind === 'group' ? `${w.name}[${show(w.items)}]` : w.kind === 'signal' ? w.key.slice(4) : w.label)).join(' ')
    // dropped on an item of the group: into the group, after it when coming from above
    expect(show(items.moveItems(list, [0], 2))).toBe('G[b a c] d')
    expect(show(items.moveItems(list, [4], 2))).toBe('a G[d b c]')
    // dropped on a top-level item, or on the header: out of the group
    expect(show(items.moveItems(list, [3], 0))).toBe('c a G[b] d')
    expect(show(items.moveItems(list, [2], 1))).toBe('a b G[c] d')
    expect(show(items.moveItems(list, [0], 1))).toBe('G[b c] a d')
    // inside the group
    expect(show(items.moveItems(list, [2], 3))).toBe('a G[c b] d')
    // the header takes the whole group; its own items are not a place to drop it
    expect(show(items.moveItems(list, [1], 4))).toBe('a d G[b c]')
    expect(show(items.moveItems(list, [1, 2], 0))).toBe('G[b c] a d')
    expect(items.moveItems(list, [1], 2)).toBe(list)
    // a group dropped on an item of another group lands beside that group
    const h: items.GroupItem = { kind: 'group', id: 'g2', name: 'H', collapsed: false, items: [item('/tb/e')] }
    expect(show(items.moveItems([...list, h], [5], 3))).toBe('a H[e] G[b c] d')
    // the header of an empty group takes the items in
    expect(show(items.moveItems([item('/tb/a'), { ...g, items: [] }], [0], 1))).toBe('G[a]')
  })
  it('puts signals in a group by name, creating it when needed', () => {
    const list = [item('/tb/clk', 'hex'), item('/tb/a')]
    const created = items.addToGroup(list, 'Control', [clk, q, clk])
    const g = created[1] as items.GroupItem
    // a signal already in the list moves into the group with its radix
    expect(created).toEqual([item('/tb/a'), { kind: 'group', id: g.id, name: 'Control', collapsed: false, items: [item('/tb/clk', 'hex'), item('/tb/uut/q')] }])
    // same name: the group grows; what is already in it stays
    expect(items.addToGroup(created, 'Control', [q, a])).toEqual([{ ...g, items: [...g.items, item('/tb/a')] }])
    expect(items.addToGroup(created, 'Control', [clk])).toBe(created)
  })
  it('gives a tall signal a row of 48 px and pushes the rows after it 24 px further down', () => {
    const index = items.indexSignals(data)
    const plain = [item('/tb/clk'), item('/tb/a'), item('/tb/uut/q')]
    const tall = items.styleItems(plain, [0], { height: 'tall' })
    expect(tall[0]).toEqual({ ...item('/tb/clk'), height: 'tall' })
    const before = items.rowLayout(items.buildRows(plain, index))
    const after = items.rowLayout(items.buildRows(tall, index))
    expect(after.rows[0]).toEqual({ top: 0, height: 48 })
    expect(after.rows.slice(1).map((r) => r.height)).toEqual([24, 24])
    expect(after.rows.slice(1).map((r, i) => r.top - before.rows[i + 1].top)).toEqual([24, 24])
    expect(after.height).toBe(before.height + 24)
    expect(items.rowAt(after, 47)).toBe(0)
    expect(items.rowAt(after, 48)).toBe(1)
    // the bits of an expanded tall bus are rows of normal height
    const bus = items.rowLayout(items.buildRows([{ ...item('/tb/a', 'bin', true), height: 'tall' }], index))
    expect(bus.rows.map((r) => r.height)).toEqual([48, 24, 24])
  })
  it('sets radix, color and height of several signals and stores the defaults as absent', () => {
    const g = { ...items.newGroup('G', [item('/tb/a')]), id: 'g1' }
    const list: items.WaveItem[] = [item('/tb/clk'), divider, g, item('/tb/uut/q')]
    // indexes: clk 0, divider 1, group 2, a 3, q 4
    const styled = items.styleItems(list, [0, 1, 2, 3], { color: 'cyan', height: 'tall', radix: 'hex' })
    const cyan = (key: string): items.SignalItem => ({ ...item(key, 'hex'), color: 'cyan', height: 'tall' })
    expect(styled).toEqual([cyan('/tb/clk'), divider, { ...g, items: [cyan('/tb/a')] }, item('/tb/uut/q')])
    const back = items.styleItems(styled, [0, 3], { color: 'green', height: 'normal' })
    expect(back).toEqual([item('/tb/clk', 'hex'), divider, { ...g, items: [item('/tb/a', 'hex')] }, item('/tb/uut/q')])
    expect(back[0]).not.toHaveProperty('color')
    expect(back[0]).not.toHaveProperty('height')
    // the rows carry the color, the bits of an expanded bus included
    const rows = items.buildRows([{ ...item('/tb/a', 'bin', true), color: 'red' }], items.indexSignals(data))
    expect(rows.map((r) => r.kind === 'signal' && r.color)).toEqual(['red', 'red', 'red'])
  })
  it('adds signals with a radix and a color, changing the matching ones already in the list', () => {
    const list = [item('/tb/clk')]
    expect(items.addSignals(list, [clk, q], { radix: 'hex', color: 'cyan' })).toEqual([
      { ...item('/tb/clk', 'hex'), color: 'cyan' },
      { ...item('/tb/uut/q', 'hex'), color: 'cyan' }
    ])
    expect(items.addSignals(list, [clk], { radix: undefined, color: undefined })).toBe(list)
  })
  it('lays the rows out one below the other and finds the row at a coordinate', () => {
    const rows = items.buildRows([divider, item('/tb/clk'), item('/tb/a')], items.indexSignals(data))
    const layout = items.rowLayout(rows)
    expect(layout.rows.map((r) => r.top)).toEqual([0, 24, 48])
    expect(layout.rows.every((r) => r.height === 24)).toBe(true)
    expect(layout.height).toBe(72)
    expect(items.rowAt(layout, 30)).toBe(1)
    expect(items.rowAt(layout, 0)).toBe(0)
    expect(items.rowAt(layout, 71)).toBe(2)
    expect(items.rowAt(layout, 72)).toBe(-1)
    expect(items.rowAt(layout, -1)).toBe(-1)
    expect(items.rowAt(items.rowLayout([]), 0)).toBe(-1)
  })
  it('builds the instance tree', () => {
    expect(buildScopes(data).map((s) => s.path.join('/'))).toEqual(['tb', 'tb/uut'])
  })
  it('picks the current instance and hides what is under a closed one', () => {
    const scopes = buildScopes(data)
    const keys = (list: typeof scopes) => list.map((s) => scopeKey(s.path))
    expect(scopeKey(currentScope(scopes, 'tb/uut')!.path)).toBe('tb/uut')
    // no choice yet, or the key of a previous simulation: the first instance
    expect(scopeKey(currentScope(scopes, '')!.path)).toBe('tb')
    expect(scopeKey(currentScope(scopes, 'other/x')!.path)).toBe('tb')
    expect(currentScope([], '')).toBeUndefined()
    expect(keys(visibleScopes(scopes, new Set()))).toEqual(['tb', 'tb/uut'])
    expect(keys(visibleScopes(scopes, new Set(['tb'])))).toEqual(['tb'])
    // closing a leaf hides nothing
    expect(keys(visibleScopes(scopes, new Set(['tb/uut'])))).toEqual(['tb', 'tb/uut'])
  })
})

describe('search by name', () => {
  const rows = items.buildRows([item('/tb/clk'), divider, item('/tb/a', 'bin', true), item('/tb/uut/q')], items.indexSignals(data))
  it('finds the next signal row by the name shown, wrapping around', () => {
    // rows: clk, divider, a, a(1), a(0), q
    expect(items.findRowByName(rows, 'A', -1)).toBe(2)
    expect(items.findRowByName(rows, 'q', 2)).toBe(5)
    expect(items.findRowByName(rows, 'k', 0)).toBe(0)
    // the path before the name does not count
    expect(items.findRowByName(rows, 'tb', -1)).toBe(-1)
    expect(items.findRowByName(rows, '', -1)).toBe(-1)
  })
})

describe('time axis', () => {
  it('chooses 1-2-5 ruler steps in whole time units', () => {
    expect(niceStep(37)).toBe(50)
    expect(niceStep(0.13)).toBeCloseTo(0.2)
    expect(rulerStep({ start: 0, scale: 0.001 }, 1)).toBe(1)
  })
  it('zooms around the pointer and fits the whole run', () => {
    const v = zoomView({ start: 0, scale: 1 }, 0.5, 100, 1000)
    expect(v.start + 100 * v.scale).toBeCloseTo(100)
    expect(fitView(1000, 520)).toEqual({ start: 0, scale: 2 })
  })
  it('snaps cursors to edges', () => {
    expect(snapToEdge(9, clk, 1)).toBe(10)
    expect(snapToEdge(30, undefined, 1)).toBe(30)
  })
  it('moves the view to show a time outside it, keeping the zoom', () => {
    const v = { start: 100, scale: 2 }
    // 200 px at 2 units per pixel: the view covers 100 to 500
    expect(revealTime(v, 300, 200)).toBe(v)
    expect(revealTime(v, 500, 200)).toBe(v)
    expect(revealTime(v, 900, 200)).toEqual({ start: 700, scale: 2 })
    expect(revealTime(v, 50, 200)).toEqual({ start: 0, scale: 2 })
  })
})

describe('column widths', () => {
  it('shrinks the Value column first, then the names, never below the minimum', () => {
    expect(resizeColumns('total', [230, 110], -50)).toEqual([230, 60])
    expect(resizeColumns('total', [230, 110], -500)).toEqual([60, 40])
    expect(resizeColumns('name', [230, 110], 20)).toEqual([250, 110])
  })
})
