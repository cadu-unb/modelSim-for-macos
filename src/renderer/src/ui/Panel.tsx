/**
 * Frame of a movable panel: a header with the title and a menu button (Move to Left / Right /
 * Bottom, Hide) above the content. The header is also the handle of the panel: pressing it may
 * start a drag, a double click asks to maximize. It only draws and reports; where the panel goes
 * is decided by the caller, with the arrangement of `layout.ts`.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { PanelId, Region } from './layout'

/** Entries of the panel menu that move it, in the order shown. */
const MOVES: { region: Region; label: string }[] = [
  { region: 'left', label: 'Move to Left' },
  { region: 'right', label: 'Move to Right' },
  { region: 'bottom', label: 'Move to Bottom' }
]

interface Props {
  id: PanelId
  /** text of the header, or what stands for it (e.g. the tabs of the panel) */
  title: ReactNode
  /** region the panel is in: its entry of the menu is marked */
  region: Region
  /** extra class names of the panel element */
  className?: string
  onMove: (region: Region) => void
  onHide: () => void
  /** the main button was pressed on the header (not on the menu button): a drag of the panel may start */
  onDragStart: (e: React.PointerEvent) => void
  /** double click on the header: maximize the panel, or restore it */
  onMaximize: () => void
  children: ReactNode
}

/** Draw the panel `id` as `.panel.panel-<id>`: header, menu and `children` as the content. */
export default function Panel({ id, title, region, className, onMove, onHide, onDragStart, onMaximize, children }: Props) {
  /** where the open menu hangs from (window coordinates); null while it is closed */
  const [menu, setMenu] = useState<{ top: number; right: number } | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return
    const onMouseDown = (ev: MouseEvent) => {
      const target = ev.target as Node
      if (!popup.current?.contains(target) && !button.current?.contains(target)) setMenu(null)
    }
    document.addEventListener('mousedown', onMouseDown)
    return () => document.removeEventListener('mousedown', onMouseDown)
  }, [menu])

  const toggleMenu = () => {
    if (menu) return setMenu(null)
    const r = button.current!.getBoundingClientRect()
    setMenu({ top: r.bottom, right: window.innerWidth - r.right })
  }
  const choose = (act: () => void) => {
    setMenu(null)
    act()
  }
  // the menu never takes the keyboard focus: a field of the panel (the command field of the
  // Transcript) keeps it while the panel is moved
  const keepFocus = (e: React.MouseEvent) => e.preventDefault()
  const onMenuButton = (e: React.SyntheticEvent) => !!(e.target as Element).closest('.panel-menu-btn')

  return (
    <div className={`panel panel-${id}${className ? ` ${className}` : ''}`}>
      <div
        className="panel-head"
        onPointerDown={(e) => e.button === 0 && !onMenuButton(e) && onDragStart(e)}
        onDoubleClick={(e) => !onMenuButton(e) && onMaximize()}
      >
        <div className="panel-head-title">{title}</div>
        <button ref={button} className={'mini panel-menu-btn' + (menu ? ' on' : '')} title="Move or hide this panel" onMouseDown={keepFocus} onClick={toggleMenu}>
          ⋯
        </button>
      </div>
      <div className="panel-body">{children}</div>
      {menu && (
        <div ref={popup} className="ctx panel-menu" style={{ top: menu.top, right: menu.right }} onMouseDown={keepFocus}>
          {MOVES.map((m) => (
            <div key={m.region} className={'ctx-item' + (m.region === region ? ' on' : '')} onClick={() => choose(() => onMove(m.region))}>
              {m.label}
            </div>
          ))}
          <div className="ctx-sep" />
          <div className="ctx-item" onClick={() => choose(onHide)}>
            Hide
          </div>
        </div>
      )}
    </div>
  )
}
