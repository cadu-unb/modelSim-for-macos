/**
 * In-app menu bar, drawn inside the title bar on platforms without a native menu. It renders
 * shared/menu.ts and handles opening, hovering and arrow-key navigation; what an item does and
 * whether it is enabled is decided by the caller. Shortcuts are not handled here (see App.tsx).
 */
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { WindowInfo } from '@shared/contract'
import { formatAccelerator, MENU, type MenuEntry, type MenuItemSpec } from '@shared/menu'

interface Props {
  /** decides how accelerators are written next to each item */
  platform: WindowInfo['platform']
  isDisabled: (item: MenuEntry) => boolean
  /** true for an item drawn with a mark (a panel that is shown) */
  isChecked: (item: MenuEntry) => boolean
  /** called with an enabled item when it is clicked or chosen with Enter */
  onItem: (item: MenuEntry) => void
}

/** Render one title per menu of `MENU`; the open menu's items appear in a list below its title. */
export default function MenuBar({ platform, isDisabled, isChecked, onItem }: Props) {
  /** index in MENU of the open menu, or null when all are closed */
  const [open, setOpen] = useState<number | null>(null)
  /** index of the highlighted item in the open menu, or -1 */
  const [active, setActive] = useState(-1)
  const bar = useRef<HTMLDivElement>(null)
  const titles = useRef<(HTMLDivElement | null)[]>([])

  const selectable = (item: MenuItemSpec): item is MenuEntry => !('separator' in item) && !isDisabled(item)
  const close = () => setOpen(null)
  const show = (index: number, highlight = -1) => {
    setOpen(index)
    setActive(highlight)
  }
  const run = (item: MenuItemSpec) => {
    if (!selectable(item)) return
    close()
    onItem(item)
  }

  // No dependency list: the listeners must see the current `active` and `isDisabled`.
  useEffect(() => {
    if (open === null) return
    const items = MENU[open].items
    /** Next selectable item from `from` in direction `dir` (wrapping), or -1 when there is none. */
    const next = (from: number, dir: 1 | -1) => {
      let j = from < 0 && dir < 0 ? 0 : from
      for (let n = 0; n < items.length; n++) {
        j = (j + dir + items.length) % items.length
        if (selectable(items[j])) return j
      }
      return -1
    }
    const switchMenu = (dir: 1 | -1) => {
      const index = (open + dir + MENU.length) % MENU.length
      show(index, MENU[index].items.findIndex(selectable))
    }
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') close()
      else if (ev.key === 'ArrowDown') setActive(next(active, 1))
      else if (ev.key === 'ArrowUp') setActive(next(active, -1))
      else if (ev.key === 'ArrowRight') switchMenu(1)
      else if (ev.key === 'ArrowLeft') switchMenu(-1)
      else if (ev.key === 'Enter' && active >= 0) run(items[active])
      else return
      // an open menu owns these keys: the editor underneath must not see them
      ev.preventDefault()
      ev.stopPropagation()
    }
    const onMouseDown = (ev: MouseEvent) => {
      if (!bar.current?.contains(ev.target as Node)) close()
    }
    window.addEventListener('keydown', onKey, true)
    document.addEventListener('mousedown', onMouseDown)
    window.addEventListener('blur', close)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('blur', close)
    }
  })

  const menu = open === null ? null : MENU[open]
  const anchor = open === null ? null : titles.current[open]?.getBoundingClientRect()

  return (
    <div className="menubar" role="menubar" ref={bar} onDoubleClick={(e) => e.stopPropagation()}>
      {MENU.map((m, i) => (
        <div
          key={m.label}
          ref={(el) => {
            titles.current[i] = el
          }}
          role="menuitem"
          className={'menu-title' + (open === i ? ' open' : '')}
          // flushSync: the list must exist as soon as the click returns, because scripted clicks
          // (the smoke test) query it right away
          onClick={() => flushSync(() => (open === i ? close() : show(i)))}
          onMouseEnter={() => open !== null && open !== i && show(i)}
        >
          {m.label}
        </div>
      ))}
      {menu && (
        // position: fixed, because the title bar clips its overflow
        <div className="menu-popup" role="menu" style={{ left: anchor?.left ?? 0, top: anchor?.bottom ?? 0 }}>
          {menu.items.map((item, j) =>
            'separator' in item ? (
              <div key={j} className="ctx-sep" />
            ) : (
              <div
                key={j}
                role="menuitem"
                aria-disabled={isDisabled(item)}
                aria-checked={isChecked(item) || undefined}
                className={'menu-item' + (isDisabled(item) ? ' disabled' : '') + (isChecked(item) ? ' checked' : '') + (j === active ? ' active' : '')}
                onMouseEnter={() => setActive(selectable(item) ? j : -1)}
                onClick={() => run(item)}
              >
                <span>{item.label}</span>
                {item.accelerator && <span className="menu-accel">{formatAccelerator(item.accelerator, platform)}</span>}
              </div>
            )
          )}
        </div>
      )}
    </div>
  )
}
