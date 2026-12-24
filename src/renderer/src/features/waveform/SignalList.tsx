/**
 * Left part of the wave window: signal names (with +/− for buses), their value at the active cursor, and
 * the dividers and group headers, which span both columns. Turns mouse gestures into selection
 * requests; the selection itself belongs to the caller.
 */
import { useRef, useSyncExternalStore } from 'react'
import { isBus, ROW_H, rowValueText, type Row, type RowLayout } from './waveItems'
import { activeCursorOf, type WaveView } from './waveView'

interface Props {
  rows: Row[]
  /** vertical position of each row (`rowLayout(rows)`) */
  layout: RowLayout
  nameW: number
  valueW: number
  /** indexes of the selected rows */
  selected: ReadonlySet<number>
  /** the active row among the selected ones, marked apart */
  anchor: number | null
  /** store read by the value column to follow the active cursor */
  waveView: WaveView
  forced?: Set<string>
  onSelect: (row: number, mode: SelectMode) => void
  onMenu: (row: number, x: number, y: number) => void
  onToggleExpand: (wi: number) => void
  /** open or close the group `id` */
  onToggleGroup: (id: string) => void
  /** drag & drop: row `fromRow` was dropped on the item of index `to` */
  onMove: (fromRow: number, to: number) => void
}

/** How a mouse gesture changes the selection: plain click, Ctrl+click or Shift+click. */
export type SelectMode = 'click' | 'toggle' | 'range'

const selectMode = (e: React.MouseEvent): SelectMode => (e.shiftKey ? 'range' : e.ctrlKey || e.metaKey ? 'toggle' : 'click')

/** Mouse handlers that select row `i`. */
function selectHandlers(i: number, selected: ReadonlySet<number>, onSelect: Props['onSelect']) {
  return {
    onMouseDown: (e: React.MouseEvent) => {
      if (e.button !== 0) return
      const mode = selectMode(e)
      // pressing a row that is already selected may start a drag of the whole selection:
      // narrowing it to this row waits for the click, which a drag never fires
      if (mode === 'click' && selected.has(i)) return
      onSelect(i, mode)
    },
    onClick: (e: React.MouseEvent) => {
      if (selectMode(e) === 'click') onSelect(i, 'click')
    }
  }
}

const selClass = (i: number, selected: ReadonlySet<number>, anchor: number | null) =>
  (selected.has(i) ? ' sel' : '') + (i === anchor ? ' anchor' : '')

/**
 * Value column: each signal at the time of the active cursor. It subscribes to the store by itself, so moving the cursor renders only
 * this column and not the names beside it.
 */
function ValueColumn({ rows, layout, valueW, selected, waveView, onSelect }: Pick<Props, 'rows' | 'layout' | 'valueW' | 'selected' | 'waveView' | 'onSelect'>) {
  const cursor = useSyncExternalStore(waveView.subscribe, () => activeCursorOf(waveView.get()))?.t ?? null
  return (
    <div className="wave-values" style={{ width: valueW }}>
      {rows.map((r, i) => {
        // the divider or group header drawn by the names column covers this cell
        if (r.kind !== 'signal') return <div key={r.key} style={{ height: layout.rows[i].height }} />
        const text = rowValueText(r, cursor)
        return (
          <div key={r.key} className={'wave-value' + (selected.has(i) ? ' sel' : '')} style={{ height: layout.rows[i].height }} {...selectHandlers(i, selected, onSelect)} title={text}>
            {text}
          </div>
        )
      })}
    </div>
  )
}

export default function SignalList({ rows, layout, nameW, valueW, selected, anchor, waveView, forced, onSelect, onMenu, onToggleExpand, onToggleGroup, onMove }: Props) {
  // row where the drag started
  const dragFrom = useRef<number | null>(null)
  return (
    // one spare row of space after the last row
    <div style={{ height: layout.height + ROW_H, display: 'flex' }}>
      <div className="wave-names" style={{ width: nameW }}>
        {rows.map((r, i) => {
          const drag = {
            draggable: r.bit === null,
            onDragStart: () => void (dragFrom.current = i),
            // a drag that ends elsewhere must not be taken for the origin of a later drop (e.g. of signals from the Objects panel)
            onDragEnd: () => void (dragFrom.current = null),
            onDragOver: (e: React.DragEvent) => e.preventDefault(),
            onDrop: () => {
              if (dragFrom.current !== null) onMove(dragFrom.current, r.wi)
              dragFrom.current = null
            },
            ...selectHandlers(i, selected, onSelect),
            onContextMenu: (e: React.MouseEvent) => {
              e.preventDefault()
              onMenu(i, e.clientX, e.clientY)
            }
          }
          if (r.kind === 'divider')
            return (
              <div
                key={r.key}
                className={'wave-divider' + selClass(i, selected, anchor)}
                // 1 px more: the border between the two columns
                style={{ height: layout.rows[i].height, width: nameW + valueW + 1 }}
                title={r.label}
                {...drag}
              >
                <span className="label">{r.label}</span>
              </div>
            )
          if (r.kind === 'group')
            return (
              <div
                key={r.key}
                className={'wave-group' + selClass(i, selected, anchor)}
                // 1 px more: the border between the two columns
                style={{ height: layout.rows[i].height, width: nameW + valueW + 1 }}
                title={`${r.name} (${r.count} ${r.count === 1 ? 'signal' : 'signals'})`}
                {...drag}
              >
                <span
                  className="toggle"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation()
                    onToggleGroup(r.id)
                  }}
                  title={r.collapsed ? 'Open group' : 'Close group'}
                >
                  {r.collapsed ? '▸' : '▾'}
                </span>
                <span className="name">{r.name}</span>
                <span className="count">({r.count})</span>
              </div>
            )
          const leaf = r.key.split('/').filter(Boolean).pop()!
          const bus = r.bit === null && isBus(r.sig)
          return (
            <div
              key={r.key}
              className={'wave-name' + selClass(i, selected, anchor) + (r.sig ? '' : ' missing') + (r.bit !== null ? ' bit' : '') + (r.group ? ' in-group' : '')}
              style={{ height: layout.rows[i].height }}
              title={`${r.key}${r.sig ? ` [${r.sig.width} bit]` : ' (not in waveform)'}`}
              {...drag}
            >
              {bus ? (
                <span
                  className="expand"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation()
                    onToggleExpand(r.wi)
                  }}
                  title={r.expanded ? 'Collapse bits' : 'Expand bits'}
                >
                  {r.expanded ? '−' : '+'}
                </span>
              ) : (
                <span className="expand none" />
              )}
              <span className="leaf">{r.bit !== null ? `(${r.bit})` : leaf}</span>
              {bus && <span className="width">[{r.sig!.width - 1}:0]</span>}
              {forced?.has(r.key) && <span className="forced" title="driven by force">F</span>}
            </div>
          )
        })}
      </div>
      <ValueColumn rows={rows} layout={layout} valueW={valueW} selected={selected} waveView={waveView} onSelect={onSelect} />
    </div>
  )
}
