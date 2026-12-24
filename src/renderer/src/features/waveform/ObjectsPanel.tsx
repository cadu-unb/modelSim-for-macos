/**
 * Signal browser (ModelSim's "Objects" pane): the signals of the current instance with their
 * value at the active cursor of the wave window and their kind (port direction or internal
 * signal). It is the content of a panel of the app, which draws the title; the instance is
 * chosen in the sim tab of the side panel, not here.
 */
import { useMemo, useState, useSyncExternalStore } from 'react'
import type { PortMode } from '@shared/vhdl/scan'
import { defaultRadix } from '@shared/waveform/radix'
import type { VcdData, VcdSignal } from '@shared/waveform/vcd'
import { buildScopes, currentScope } from './scopes'
import { signalKey, signalValueText } from './waveItems'
import { activeCursorOf, type WaveView } from './waveView'

/** What the Kind column shows: the direction of a port, or `Signal` for anything that is not a port. */
export type ObjectKind = 'In' | 'Out' | 'InOut' | 'Signal'

/** Kind shown for each port mode; `buffer` reads as an output and `linkage` as bidirectional. */
const KIND_OF_MODE: Record<PortMode, ObjectKind> = { in: 'In', out: 'Out', inout: 'InOut', buffer: 'Out', linkage: 'InOut' }

/** Kind of the signal called `name`, given the ports of the entity of its instance. */
export const objectKind = (name: string, ports: ReadonlyMap<string, PortMode>): ObjectKind => {
  const mode = ports.get(name.toLowerCase())
  return mode ? KIND_OF_MODE[mode] : 'Signal'
}

/** Drag data type of signals dragged out of the panel; the data is a JSON array of signal keys. */
export const SIGNALS_DRAG_TYPE = 'application/x-vhdlsim-signals'

type SortColumn = 'name' | 'kind'

interface Props {
  data: VcdData
  /** scope key of the current instance ('' = the first one) */
  instance: string
  /** port name (lower case) → mode, for the entity of the current instance; empty when it is not known */
  ports: ReadonlyMap<string, PortMode>
  /** store of the wave window, read to follow its active cursor */
  waveView: WaveView
  onAdd: (signals: VcdSignal[]) => void
}

/**
 * List the signals of the current instance (Name, Value, Kind) with a name filter. Click,
 * Ctrl+click and Shift+click select; Add to Wave sends the selected ones (all, with none
 * selected), double-click sends one, and the rows can be dragged to the signal list of the wave.
 * A click on the Name or Kind header sorts by it, a second click inverts.
 */
export default function ObjectsPanel({ data, instance, ports, waveView, onAdd }: Props) {
  const scopes = useMemo(() => buildScopes(data), [data])
  const [filter, setFilter] = useState('')
  const [sort, setSort] = useState<{ column: SortColumn; desc: boolean } | null>(null)
  /** keys of the selected signals; the ones not listed at the moment are ignored */
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  /** key where a Shift+click range starts */
  const [anchor, setAnchor] = useState<string | null>(null)
  // without a cursor the values are the ones at the end of the simulation
  const t = useSyncExternalStore(waveView.subscribe, () => activeCursorOf(waveView.get()))?.t ?? data.endTime

  const current = currentScope(scopes, instance)
  const sigs = useMemo(() => {
    const list = (current?.signals ?? []).filter((s) => s.name.toLowerCase().includes(filter.toLowerCase()))
    if (!sort) return list
    const text = (s: VcdSignal) => (sort.column === 'name' ? s.name : objectKind(s.name, ports))
    return [...list].sort((a, b) => text(a).localeCompare(text(b)) * (sort.desc ? -1 : 1))
  }, [current, filter, sort, ports])
  const picked = sigs.filter((s) => selected.has(signalKey(s)))

  const sortBy = (column: SortColumn) => setSort((s) => ({ column, desc: s?.column === column && !s.desc }))
  const arrow = (column: SortColumn) => (sort?.column === column ? (sort.desc ? ' ▾' : ' ▴') : '')

  const select = (i: number, e: React.MouseEvent) => {
    const key = signalKey(sigs[i])
    if (e.shiftKey) {
      const from = Math.max(0, sigs.findIndex((s) => signalKey(s) === anchor))
      setSelected(new Set(sigs.slice(Math.min(from, i), Math.max(from, i) + 1).map(signalKey)))
      return
    }
    if (e.ctrlKey || e.metaKey) {
      const next = new Set(selected)
      if (!next.delete(key)) next.add(key)
      setSelected(next)
    } else setSelected(new Set([key]))
    setAnchor(key)
  }
  const plain = (e: React.MouseEvent) => !e.shiftKey && !e.ctrlKey && !e.metaKey

  return (
    <div className="objects">
      <div className="objects-bar">
        <input className="objects-filter" placeholder="Filter…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <button className="mini" onClick={() => onAdd(picked.length ? picked : sigs)} title={picked.length ? 'Add the selected signals to the wave' : 'add wave *'}>
          Add to Wave
        </button>
      </div>
      <div className="objects-head">
        <span className="sortable" onClick={() => sortBy('name')} title="Sort by name">Name{arrow('name')}</span>
        <span>Value</span>
        <span className="sortable" onClick={() => sortBy('kind')} title="Sort by kind">Kind{arrow('kind')}</span>
      </div>
      <div className="objects-list">
        {sigs.map((s, i) => {
          const key = signalKey(s)
          const value = signalValueText(s, defaultRadix(s.width), t)
          return (
            <div
              key={key}
              className={'obj' + (selected.has(key) ? ' sel' : '')}
              draggable
              title={`${key}${s.width > 1 ? ` [${s.width - 1}:0]` : ''} — double-click or drag to add to wave`}
              onMouseDown={(e) => {
                // pressing a selected row may start a drag of the whole selection:
                // narrowing it to this row waits for the click, which a drag never fires
                if (e.button === 0 && !(plain(e) && selected.has(key))) select(i, e)
              }}
              onClick={(e) => plain(e) && select(i, e)}
              onDoubleClick={() => onAdd([s])}
              onDragStart={(e) => {
                const dragged = selected.has(key) ? picked : [s]
                e.dataTransfer.setData(SIGNALS_DRAG_TYPE, JSON.stringify(dragged.map(signalKey)))
                e.dataTransfer.effectAllowed = 'copy'
              }}
            >
              <span className="obj-name">{s.name}</span>
              <span className="obj-value" title={value}>{value}</span>
              <span className="obj-kind">{objectKind(s.name, ports)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
