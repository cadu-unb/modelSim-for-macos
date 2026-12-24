/**
 * Right-click menu of a wave row. Signal: force, the Radix, Color and Height submenus, insert divider, remove. Divider: rename, remove.
 * Group header: rename, ungroup, remove group. With several rows selected, signals and dividers also offer Group….
 * Radix, color, height, group and remove are for every selected row (the caller applies them); the others are for the clicked row.
 */
import { Fragment, useState, type ReactNode } from 'react'
import { RADIX_LABEL, type Radix } from '@shared/waveform/radix'
import { WAVE_PALETTES } from '../../ui/theme'
import { useTheme } from '../../ui/useTheme'
import { WAVE_COLOR_NAMES, type WaveColor } from './theme'
import type { RowHeight } from './waveItems'

interface CommonProps {
  x: number
  y: number
  onRemove: () => void
  onClose: () => void
}

interface SelectionProps extends CommonProps {
  /** how many rows are selected; above one, the menu opens with a title saying so */
  count: number
  /** asks for a name and gathers the selected rows into a group; offered with several rows selected */
  onGroup: () => void
}

interface SignalProps extends SelectionProps {
  kind: 'signal'
  radix: Radix
  /** color and height of the clicked signal, marked in their submenus */
  color: WaveColor
  height: RowHeight
  forced: boolean
  /** absent when forcing is not available (e.g. an external .vcd) */
  onForce?: () => void
  onNoForce?: () => void
  onRadix: (r: Radix) => void
  onColor: (c: WaveColor) => void
  onHeight: (h: RowHeight) => void
  onRadixAll: () => void
  /** asks for a label and inserts a divider above this signal */
  onInsertDivider: () => void
}

interface DividerProps extends SelectionProps {
  kind: 'divider'
  /** asks for the new label */
  onRename: () => void
}

/** Menu of a group header; `onRemove` removes the group and the signals in it. */
interface GroupProps extends CommonProps {
  kind: 'group'
  /** asks for the new name */
  onRename: () => void
  /** dissolves the group, keeping its signals */
  onUngroup: () => void
}

type Props = SignalProps | DividerProps | GroupProps

const HEIGHT_LABEL: Record<RowHeight, string> = { normal: 'Normal', tall: 'Tall' }

const capitalized = (s: string) => s[0].toUpperCase() + s.slice(1)

/** Context menu of the row under the mouse; which entries it has depends on `kind` (see the top of this file). */
export default function WaveContextMenu(p: Props) {
  /** label of the submenu that is open, if any */
  const [openSub, setOpenSub] = useState<string | null>(null)
  /** the swatches show the colors as the wave paints them in the theme on screen */
  const signalColors = WAVE_PALETTES[useTheme()].signals
  /** Entry that opens a submenu beside it, on hover or click; choosing an entry of the submenu closes the whole menu. */
  const submenu = (label: string, children: ReactNode) => (
    <div className={'ctx-item sub' + (openSub === label ? ' open' : '')} onMouseEnter={() => setOpenSub(label)} onClick={() => setOpenSub(label)}>
      {label}
      {openSub === label && (
        <div className="ctx-sub" onClick={(e) => e.stopPropagation()}>
          {children}
        </div>
      )}
    </div>
  )
  const item = (label: string, action: () => void, className = '') => (
    <div
      className={'ctx-item ' + className}
      onClick={() => {
        action()
        p.onClose()
      }}
    >
      {label}
    </div>
  )
  if (p.kind === 'group')
    return (
      <div className="ctx" style={{ left: p.x, top: p.y }} onClick={(e) => e.stopPropagation()}>
        {item('Rename…', p.onRename)}
        {item('Ungroup', p.onUngroup)}
        {item('Remove Group', p.onRemove, 'danger')}
      </div>
    )
  const many = p.count > 1
  const title = many && <div className="ctx-title">{p.count} items selected</div>
  if (p.kind === 'divider')
    return (
      <div className="ctx" style={{ left: p.x, top: p.y }} onClick={(e) => e.stopPropagation()}>
        {title}
        {item('Rename…', p.onRename)}
        {many && item('Group…', p.onGroup)}
        {item(many ? `Remove ${p.count} items` : 'Remove', p.onRemove, 'danger')}
      </div>
    )
  return (
    <div className="ctx" style={{ left: p.x, top: p.y }} onClick={(e) => e.stopPropagation()}>
      {title}
      {p.onForce && (
        <>
          {item('Force…', p.onForce)}
          {p.forced && p.onNoForce && item('NoForce', p.onNoForce)}
          <div className="ctx-sep" />
        </>
      )}
      {submenu(
        'Radix',
        (Object.keys(RADIX_LABEL) as Radix[]).map((rx) => <Fragment key={rx}>{item(RADIX_LABEL[rx], () => p.onRadix(rx), p.radix === rx ? 'on' : '')}</Fragment>)
      )}
      {submenu(
        'Color',
        WAVE_COLOR_NAMES.map((c) => (
          <div
            key={c}
            className={'ctx-item' + (p.color === c ? ' on' : '')}
            onClick={() => {
              p.onColor(c)
              p.onClose()
            }}
          >
            <span className="ctx-swatch" style={{ background: signalColors[c] }} />
            {capitalized(c)}
          </div>
        ))
      )}
      {submenu(
        'Height',
        (Object.keys(HEIGHT_LABEL) as RowHeight[]).map((h) => <Fragment key={h}>{item(HEIGHT_LABEL[h], () => p.onHeight(h), p.height === h ? 'on' : '')}</Fragment>)
      )}
      <div className="ctx-sep" />
      {item('Apply radix to all signals', p.onRadixAll)}
      {item('Insert Divider…', p.onInsertDivider)}
      {many && item('Group…', p.onGroup)}
      {item(many ? `Remove ${p.count} items from wave (Del)` : 'Remove from wave (Del)', p.onRemove, 'danger')}
    </div>
  )
}
