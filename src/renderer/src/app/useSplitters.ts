/** Dragging of the dividers between a region and the center: it changes the size of the region in the arrangement. */
import { resizeRegion, type Layout, type Region } from '../ui/layout'

/**
 * Give `drag(region)`, the mouse-down handler of the divider of that region. `change` replaces
 * the arrangement (see `useLayout`).
 */
export function useSplitters(layout: Layout, change: (fn: (layout: Layout) => Layout) => void) {
  const drag = (region: Region) => (e: React.MouseEvent) => {
    e.preventDefault()
    const horizontal = region !== 'bottom'
    const start = horizontal ? e.clientX : e.clientY
    const init = layout.sizes[region]
    // `left` grows with the mouse; `right` and `bottom` grow against it
    const sign = region === 'left' ? 1 : -1
    const move = (ev: MouseEvent) => {
      const size = init + sign * ((horizontal ? ev.clientX : ev.clientY) - start)
      change((l) => resizeRegion(l, region, size, horizontal ? window.innerWidth : window.innerHeight))
    }
    const up = () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }

  return { drag }
}
