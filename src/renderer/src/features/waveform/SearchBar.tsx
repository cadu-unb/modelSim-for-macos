/**
 * Search bar of the wave window, with three modes: find a signal of the list by name, find the
 * instant at which the active signal takes a value, and find an edge of the active signal.
 * It only asks: selecting the row and moving the cursor are done by the caller, and the search
 * itself is in `@shared/waveform/search` and `waveItems.ts`.
 */
import { useState } from 'react'
import { EDGE_KINDS, findEdge, findValue, type EdgeKind } from '@shared/waveform/search'
import type { VcdSignal } from '@shared/waveform/vcd'
import { CloseIcon } from '../../ui/icons'
import { findRowByName, type Row } from './waveItems'
import { activeCursorOf, type WaveView } from './waveView'

/** What the bar looks for. */
export type SearchMode = 'signal' | 'value' | 'edge'

const MODES: { id: SearchMode; label: string; title: string }[] = [
  { id: 'signal', label: 'Signal', title: 'Find a signal of the list by name' },
  { id: 'value', label: 'Value', title: 'Find where the active signal takes a value' },
  { id: 'edge', label: 'Edge', title: 'Find an edge of the active signal' }
]

interface Props {
  rows: Row[]
  /** index of the active row; the search by name continues after it */
  anchor: number | null
  /** signal of the active row, searched by the Value and Edge modes; undefined when there is none */
  sig: VcdSignal | undefined
  /** store the time of the active cursor is read from */
  waveView: WaveView
  /** select row `row` and bring it into view */
  onSelectRow: (row: number) => void
  /** take the active cursor to time `t` (VCD units); false when it could not move */
  onGoto: (t: number) => boolean
  onClose: () => void
}

export default function SearchBar({ rows, anchor, sig, waveView, onSelectRow, onGoto, onClose }: Props) {
  const [mode, setMode] = useState<SearchMode>('signal')
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const [kind, setKind] = useState<EdgeKind>('any')
  /** result of the last search that moved nothing; empty when the last one worked */
  const [status, setStatus] = useState('')

  /** Select the next row named like `query`, looking after row `from`. */
  const findName = (query: string, from: number) => {
    if (!query.trim()) return setStatus('')
    const row = findRowByName(rows, query, from)
    if (row < 0) return setStatus('Not found')
    setStatus('')
    onSelectRow(row)
  }

  /** Take the active cursor to the next (1) or previous (-1) value or edge of the active signal. */
  const jump = (dir: 1 | -1) => {
    if (!sig) return setStatus('Select a signal')
    // without a cursor the search covers the whole run, starting before its first change
    const from = activeCursorOf(waveView.get())?.t ?? (dir === 1 ? -1 : Infinity)
    const t = mode === 'edge' ? findEdge(sig, from, dir, kind) : findValue(sig, from, dir, value)
    setStatus(t === null ? 'Not found' : onGoto(t) ? '' : 'Cursor locked')
  }

  return (
    <div
      className="wave-search"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
        // Ctrl+F here has nothing to open: only keep the browser from handling it
        else if ((e.ctrlKey || e.metaKey) && (e.key === 'f' || e.key === 'F')) e.preventDefault()
        // the keys of the wave window (F, I, O, arrows, Enter) must not act while the bar is in use
        e.stopPropagation()
      }}
    >
      {MODES.map((m) => (
        <button
          key={m.id}
          className={'mode' + (mode === m.id ? ' on' : '')}
          data-mode={m.id}
          title={m.title}
          onClick={() => {
            setMode(m.id)
            setStatus('')
          }}
        >
          {m.label}
        </button>
      ))}
      <span className="sep" />
      {mode === 'signal' && (
        <input
          key="signal"
          autoFocus
          placeholder="Signal name"
          title="Type part of the name; Enter goes to the next match"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            findName(e.target.value, -1)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') findName(name, anchor ?? -1)
          }}
        />
      )}
      {mode === 'value' && (
        <input
          key="value"
          autoFocus
          placeholder={'0101, 16#A, 10#9, x"A"'}
          title="Value of the active signal; Enter finds the next, Shift+Enter the previous"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setStatus('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') jump(e.shiftKey ? -1 : 1)
          }}
        />
      )}
      {mode === 'edge' && (
        <select
          autoFocus
          title="Kind of edge; rising and falling exist only for 1-bit signals"
          value={kind}
          onChange={(e) => {
            setKind(e.target.value as EdgeKind)
            setStatus('')
          }}
        >
          {EDGE_KINDS.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      )}
      {mode !== 'signal' && (
        <>
          <button className="prev" title="Find previous" onClick={() => jump(-1)}>
            ◂ Previous
          </button>
          <button className="next" title="Find next" onClick={() => jump(1)}>
            Next ▸
          </button>
        </>
      )}
      <span className="status">{status}</span>
      <span className="spacer" />
      <button className="close" title="Close (Esc)" onClick={onClose}>
        <CloseIcon />
      </button>
    </div>
  )
}
