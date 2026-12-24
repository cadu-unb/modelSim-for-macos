/**
 * Dragging a panel by its header to dock it: the gesture (`usePanelDrag`) and the three bands it
 * shows over the window while it lasts (`DropZones`), one per region. It follows the pointer and
 * reports where the panel was dropped; changing the arrangement is up to the caller. It uses
 * plain pointer events, not the drag and drop of the browser.
 */
import { useCallback, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { panelsIn, REGIONS, type Layout, type PanelId, type Region } from './layout'

/** Distance, in CSS pixels, the pointer must travel before a press on a header becomes a drag. */
export const DRAG_THRESHOLD = 6

/** A drag going on: the panel being dragged and the band under the pointer, if any. */
export interface PanelDrag {
  panel: PanelId
  over: Region | null
}

/**
 * Called when a panel is dropped on the band of `region`. `position` is where it goes among the
 * shown panels of the region (as `reorderPanel` takes it) when it was dropped over one of them;
 * null when it was dropped on the free part of the band.
 */
export type PanelDropHandler = (panel: PanelId, region: Region, position: number | null) => void

const LABELS: Record<Region, string> = { left: 'Left', right: 'Right', bottom: 'Bottom' }

const contains = (r: DOMRect, x: number, y: number) => x >= r.left && x < r.right && y >= r.top && y < r.bottom

/** The region whose band is at the point (window coordinates); null outside the bands. */
function zoneAt(x: number, y: number): Region | null {
  // the bands are measured as drawn, so that their size is set in one place (the style sheet)
  for (const zone of document.querySelectorAll<HTMLElement>('.drop-zone')) {
    if (contains(zone.getBoundingClientRect(), x, y)) return zone.dataset.region as Region
  }
  return null
}

/**
 * Where `panel` goes in `region` when dropped at the point: before the panel under the pointer
 * when the point is on its first half (upper in the side regions, left in the bottom one), after
 * it on the other half. Null when no other panel of the region is under the pointer.
 */
function positionAt(layout: Layout, panel: PanelId, region: Region, x: number, y: number): number | null {
  const others = panelsIn(layout, region).filter((p) => p !== panel)
  for (const [i, other] of others.entries()) {
    const r = document.querySelector(`.panel-${other}`)?.getBoundingClientRect()
    if (!r || !contains(r, x, y)) continue
    const firstHalf = region === 'bottom' ? x < r.left + r.width / 2 : y < r.top + r.height / 2
    return firstHalf ? i : i + 1
  }
  return null
}

/**
 * Give `start(panel, event)`, to be called on the pointer-down of the header of a panel, and
 * `drag`, the drag going on (null when there is none), for `DropZones`. A press that moves less
 * than `DRAG_THRESHOLD` is not a drag. Releasing over a band calls `onDrop`; releasing elsewhere
 * or pressing Esc cancels.
 */
export function usePanelDrag(layout: Layout, onDrop: PanelDropHandler) {
  const [drag, setDrag] = useState<PanelDrag | null>(null)
  /** what the latest render has: a drag lasts several renders */
  const latest = useRef({ layout, onDrop })
  latest.current = { layout, onDrop }

  const start = useCallback((panel: PanelId, down: { clientX: number; clientY: number }) => {
    const { clientX: x0, clientY: y0 } = down
    let dragging = false

    const move = (ev: PointerEvent) => {
      if (!dragging) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < DRAG_THRESHOLD) return
        dragging = true
        // drawn at once: the bands are found by their place on the screen, already for this event
        flushSync(() => setDrag({ panel, over: null }))
      }
      const over = zoneAt(ev.clientX, ev.clientY)
      setDrag((d) => (d && d.over === over ? d : { panel, over }))
    }
    const stop = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', stop)
      window.removeEventListener('keydown', key, true)
      if (!dragging) return
      setDrag(null)
      // the release of a drag is not a click on what the header holds (the tabs of the Project panel)
      const swallow = (ev: MouseEvent) => ev.stopPropagation()
      window.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', swallow, true))
    }
    const up = (ev: PointerEvent) => {
      const region = dragging ? zoneAt(ev.clientX, ev.clientY) : null
      stop()
      if (!region) return
      const { layout, onDrop } = latest.current
      onDrop(panel, region, positionAt(layout, panel, region, ev.clientX, ev.clientY))
    }
    const key = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return
      if (dragging) {
        // this Esc only cancels the drag: nothing else in the window (a maximized panel) reacts to it
        ev.preventDefault()
        ev.stopPropagation()
      }
      stop()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', stop)
    // capture phase: before any other Esc handler of the window
    window.addEventListener('keydown', key, true)
  }, [])

  return { drag, start }
}

/** Draw the three bands while a panel is dragged, the one under the pointer highlighted; nothing otherwise. */
export default function DropZones({ drag }: { drag: PanelDrag | null }) {
  if (!drag) return null
  return (
    <div className="drop-zones">
      {REGIONS.map((region) => (
        <div key={region} className={`drop-zone drop-zone-${region}` + (drag.over === region ? ' on' : '')} data-region={region}>
          {LABELS[region]}
        </div>
      ))}
    </div>
  )
}
