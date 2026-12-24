/**
 * One region of the window (left, right or bottom): a slot for each of its shown panels, with a
 * draggable divider between neighbours. The panels are stacked in the side regions and placed
 * side by side in the bottom one. It only places the panels; their content is drawn by App.
 */
import { useLayoutEffect, useRef, useState } from 'react'
import type { PanelId, Region } from '../ui/layout'

/** Smallest size, in CSS pixels, a panel keeps when the divider next to it is dragged. */
const MIN_PANEL_SIZE = 60

interface Props {
  region: Region
  /** the shown panels of the region, in order; with none, nothing is drawn */
  panels: PanelId[]
  /** width (side regions) or height (bottom) in CSS pixels */
  size: number
  /** the element each panel is drawn into, put in the slot of the panel */
  hosts: Record<PanelId, HTMLElement>
}

/** Slot of one panel: holds the element the panel is drawn into while the panel is in this region. */
function PanelSlot({ host, weight }: { host: HTMLElement; weight: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const slot = ref.current!
    slot.appendChild(host)
    return () => {
      // the slot of the new region may already hold it
      if (host.parentNode === slot) host.remove()
    }
  }, [host])
  return <div ref={ref} className="panel-slot" style={{ flex: `${weight} 1 0px` }} />
}

/** Draw `region` with its panels; nothing when it has none, so that it takes no space. */
export default function RegionView({ region, panels, size, hosts }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  /** share of the region each panel takes, relative to the others (1 until a divider is dragged); screen state, not saved */
  const [weights, setWeights] = useState<Partial<Record<PanelId, number>>>({})
  const stacked = region !== 'bottom'

  /** Mouse-down handler of the divider between the panels `index` and `index + 1`. */
  const drag = (index: number) => (e: React.MouseEvent) => {
    e.preventDefault()
    const slots = [...ref.current!.querySelectorAll<HTMLElement>(':scope > .panel-slot')]
    // from here on the weights are the sizes in pixels, so that moving the mouse 1 px moves the divider 1 px
    const sizes = slots.map((s) => (stacked ? s.offsetHeight : s.offsetWidth))
    const start = stacked ? e.clientY : e.clientX
    const [before, after] = [panels[index], panels[index + 1]]
    const move = (ev: MouseEvent) => {
      const wanted = (stacked ? ev.clientY : ev.clientX) - start
      const d = Math.max(MIN_PANEL_SIZE - sizes[index], Math.min(sizes[index + 1] - MIN_PANEL_SIZE, wanted))
      setWeights({ ...Object.fromEntries(panels.map((p, i) => [p, sizes[i]])), [before]: sizes[index] + d, [after]: sizes[index + 1] - d })
    }
    const up = () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }

  if (!panels.length) return null
  return (
    <div ref={ref} className={`region region-${region}`} style={stacked ? { width: size } : { height: size }}>
      {panels.flatMap((p, i) => [
        i > 0 && <div key={`split-${p}`} className="panel-split" title="Drag to resize" onMouseDown={drag(i - 1)} />,
        <PanelSlot key={p} host={hosts[p]} weight={weights[p] ?? 1} />
      ])}
    </div>
  )
}
