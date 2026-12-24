/**
 * Arrangement of the window: which region each movable panel is in, whether it is shown, and the
 * size of each region. Pure data and functions, plus reading and writing it in `localStorage`
 * (a preference of the machine, not of the project). Nothing here draws or touches the DOM; the
 * center of the window (editor and wave tabs) is fixed and is not part of the arrangement.
 */

/** Regions around the center that can hold panels. */
export const REGIONS = ['left', 'right', 'bottom'] as const
export type Region = (typeof REGIONS)[number]

/** Panels that can be moved between regions and hidden. */
export const PANELS = ['project', 'objects', 'transcript'] as const
export type PanelId = (typeof PANELS)[number]

/** Where one panel is. */
export interface PanelPlacement {
  region: Region
  visible: boolean
  /** position among the panels of the same region, smaller first; only the relative value matters */
  order: number
}

export interface Layout {
  panels: Record<PanelId, PanelPlacement>
  /** CSS pixels: the width of `left` and `right`, the height of `bottom` */
  sizes: Record<Region, number>
}

/** Key of the arrangement in `localStorage`; the suffix changes when the format does. */
export const LAYOUT_STORAGE_KEY = 'vhdlsim.layout.v1'
/** Smallest size of a region, in CSS pixels. */
export const MIN_REGION_SIZE = 140
/** Largest size of a region, as a fraction of the window. */
export const MAX_REGION_FRACTION = 0.7

/** The default arrangement: project on the left, objects on the right, transcript below, all shown. */
export function resetLayout(): Layout {
  return {
    panels: {
      project: { region: 'left', visible: true, order: 0 },
      objects: { region: 'right', visible: true, order: 0 },
      transcript: { region: 'bottom', visible: true, order: 0 }
    },
    sizes: { left: 260, right: 270, bottom: 210 }
  }
}

/** Put `panel` in `region`, after the panels already there (the same region moves it to the end). */
export function movePanel(layout: Layout, panel: PanelId, region: Region): Layout {
  const others = PANELS.filter((p) => p !== panel && layout.panels[p].region === region)
  const order = others.length ? Math.max(...others.map((p) => layout.panels[p].order)) + 1 : 0
  return { ...layout, panels: { ...layout.panels, [panel]: { ...layout.panels[panel], region, order } } }
}

/**
 * Put `panel` in `region` at `position` among the shown panels of that region: 0 makes it the
 * first, 1 the second, and a position past the end the last. The panel itself is not counted, and
 * the other panels of the region keep the order they had.
 */
export function reorderPanel(layout: Layout, panel: PanelId, region: Region, position: number): Layout {
  const others = PANELS.filter((p) => p !== panel && layout.panels[p].region === region).sort(
    (a, b) => layout.panels[a].order - layout.panels[b].order
  )
  // the shown panel it goes before; a hidden one of the region keeps its place among the others
  const next = others.filter((p) => layout.panels[p].visible)[Math.max(0, Math.trunc(position))]
  const at = next ? others.indexOf(next) : others.length
  const panels = { ...layout.panels }
  ;[...others.slice(0, at), panel, ...others.slice(at)].forEach((p, order) => {
    panels[p] = { ...layout.panels[p], region, order }
  })
  return { ...layout, panels }
}

/** Show `panel` when it is hidden, hide it when it is shown. */
export function togglePanel(layout: Layout, panel: PanelId): Layout {
  const placement = layout.panels[panel]
  return { ...layout, panels: { ...layout.panels, [panel]: { ...placement, visible: !placement.visible } } }
}

/**
 * Set the size of `region`, kept between `MIN_REGION_SIZE` and `MAX_REGION_FRACTION` of
 * `windowSize` (the width of the window for `left` and `right`, its height for `bottom`).
 */
export function resizeRegion(layout: Layout, region: Region, size: number, windowSize: number): Layout {
  const clamped = Math.round(Math.max(MIN_REGION_SIZE, Math.min(windowSize * MAX_REGION_FRACTION, size)))
  return { ...layout, sizes: { ...layout.sizes, [region]: clamped } }
}

/** The shown panels of `region`, in the order they are drawn. */
export function panelsIn(layout: Layout, region: Region): PanelId[] {
  return PANELS.filter((p) => layout.panels[p].region === region && layout.panels[p].visible).sort(
    (a, b) => layout.panels[a].order - layout.panels[b].order
  )
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

/**
 * Read an arrangement from the text `saveLayout` writes. Missing or invalid text (not JSON, a
 * panel or size missing, an unknown region, a size under the minimum) gives the default arrangement.
 */
export function parseLayout(text: string | null): Layout {
  if (!text) return resetLayout()
  try {
    const v: unknown = JSON.parse(text)
    if (!isRecord(v) || !isRecord(v.panels) || !isRecord(v.sizes)) return resetLayout()
    const panels = {} as Layout['panels']
    for (const id of PANELS) {
      const p = v.panels[id]
      if (!isRecord(p) || !REGIONS.includes(p.region as Region) || typeof p.visible !== 'boolean' || typeof p.order !== 'number' || !Number.isFinite(p.order)) return resetLayout()
      panels[id] = { region: p.region as Region, visible: p.visible, order: p.order }
    }
    const sizes = {} as Layout['sizes']
    for (const region of REGIONS) {
      const size = v.sizes[region]
      if (typeof size !== 'number' || !Number.isFinite(size) || size < MIN_REGION_SIZE) return resetLayout()
      sizes[region] = size
    }
    return { panels, sizes }
  } catch {
    return resetLayout()
  }
}

/** Read the saved arrangement; the default one when nothing valid is saved. */
export function loadLayout(storage: Pick<Storage, 'getItem'> = localStorage): Layout {
  return parseLayout(storage.getItem(LAYOUT_STORAGE_KEY))
}

/** Save the arrangement for the next time the app opens. */
export function saveLayout(layout: Layout, storage: Pick<Storage, 'setItem'> = localStorage): void {
  storage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layout))
}
