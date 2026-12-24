/**
 * Wave window: toolbar, search bar (Ctrl+F), Objects panel, signal list and the canvas with ruler and cursors, and the cursor panel under them.
 * It also hands the caller, through `imageSource`, the function that renders what is visible as a PNG image (see `exportImage.ts`).
 * State that must survive a new simulation (the list of signals, dividers and groups) is owned by the caller via
 * `waves` / `onWavesChange`; the cursors are loaded from `cursors` and reported by `onCursorsChange`; the selection (a set of rows and an anchor, see `selection.ts`) lives here. Zoom, cursors and scroll live in a
 * `waveView` store outside React: changing them repaints the canvas without rendering this component.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { findEdge } from '@shared/waveform/search'
import { formatTime } from '@shared/waveform/time'
import type { PortMode } from '@shared/vhdl/scan'
import type { VcdData, VcdSignal } from '@shared/waveform/vcd'
import { formatMs, lastMs, perfEnabled, perfLog, sinceMark, time } from '../../services/perf'
import { CursorsIcon, FitIcon, ListIcon, MinusIcon, PlusIcon } from '../../ui/icons'
import CursorPanel from './CursorPanel'
import { addCursor, cursorNear, moveCursor, nearestCursor, type Cursor } from './cursors'
import { drawWaves } from './draw'
import { waveImagePng, type ImageBackground } from './exportImage'
import ObjectsPanel, { SIGNALS_DRAG_TYPE } from './ObjectsPanel'
import SearchBar from './SearchBar'
import * as sel from './selection'
import SignalList, { type SelectMode } from './SignalList'
import { DEFAULT_WAVE_COLOR } from './theme'
import { displayEnd, fitView, revealTime, snapToEdge, viewBetween, zoomView } from './timeAxis'
import { NAME_W, VALUE_W, useColumnWidths } from './useColumnWidths'
import WaveContextMenu from './WaveContextMenu'
import * as items from './waveItems'
import type { WaveItem } from './waveItems'
import { activeCursorOf, createWaveView, type WaveView } from './waveView'

/**
 * Render the visible part of the wave window as a PNG image with this background; gives the file
 * content in base64, or null when there is nothing to show (no waveform, or the window is hidden).
 */
export type WaveImageSource = (background: ImageBackground) => string | null

/** What the Transcript commands do to the wave window (`wave zoom …`) and read from it (`examine`). Times in femtoseconds. */
export interface WaveControl {
  zoomFull: () => void
  zoomIn: () => void
  zoomOut: () => void
  /** show exactly the interval from `fromFs` to `toFs` */
  zoomRange: (fromFs: number, toFs: number) => void
  /** time of the active cursor; null when there is no cursor */
  cursorTimeFs: () => number | null
}

interface Props {
  data: VcdData | null
  waves: WaveItem[]
  onWavesChange: (w: WaveItem[]) => void
  title?: string
  /** keys of signals driven by `force` */
  forced?: Set<string>
  onForce?: (key: string, width: number) => void
  onNoForce?: (key: string) => void
  /** ask for a label and insert a divider before item `wi` */
  onInsertDivider: (wi: number) => void
  /** ask for a new label for the divider `id`, currently `label` */
  onRenameDivider: (id: string, label: string) => void
  /** ask for a name and gather the items of indexes `wis` into a new group */
  onGroup: (wis: number[]) => void
  /** ask for a new name for the group `id`, currently `name` */
  onRenameGroup: (id: string, name: string) => void
  /** cursors of the session just loaded; a new list replaces the ones on screen */
  cursors?: Cursor[]
  /** called with the new list whenever a cursor is created, moved, renamed, locked or removed */
  onCursorsChange?: (cursors: Cursor[]) => void
  /** the Image button of the toolbar was pressed */
  onExportImage?: () => void
  /** kept pointing at the function that renders the image of the current state; null while this component is not mounted */
  imageSource?: { current: WaveImageSource | null }
  /** kept pointing at the actions of the current state; null while this component is not mounted */
  control?: { current: WaveControl | null }
  /** scope key of the current instance, chosen in the sim tab of the side panel ('' = the first one) */
  instance: string
  /** port name (lower case) → mode, for the entity of the current instance; empty when it is not known */
  ports: ReadonlyMap<string, PortMode>
}

/** How close to the line of a cursor, in pixels, a click picks that cursor instead of moving the active one. */
const CURSOR_GRAB_PX = 4

/** Magnifying glass of the Find button. */
function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z M10.5 10.5l3 3" />
    </svg>
  )
}

/** Framed picture of the Image button. */
function ImageIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 3.5h11v9h-11z M2.5 10.5l3-3 2.5 2.5 2-2 3.5 3.5 M10.5 6h.01" />
    </svg>
  )
}

/** Toolbar button that zooms to the interval between the active cursor and its nearest neighbour; disabled until they are apart. */
function ZoomCursorsButton({ waveView, width }: { waveView: WaveView; width: number }) {
  const cursors = useSyncExternalStore(waveView.subscribe, () => waveView.get().cursors)
  const activeId = useSyncExternalStore(waveView.subscribe, () => waveView.get().activeCursor)
  const active = cursors.find((c) => c.id === activeId)
  const other = active && nearestCursor(cursors, active.id)
  const apart = !!active && !!other && active.t !== other.t
  return (
    <button title="Zoom between the active cursor and its nearest neighbour" onClick={() => apart && waveView.set({ view: viewBetween(active.t, other.t, width) })} disabled={!apart}>
      <CursorsIcon /> Cursors
    </button>
  )
}

/** Toolbar readout of the name and time of the active cursor; follows it by itself. */
function CursorReadout({ waveView, fmt }: { waveView: WaveView; fmt: (t: number) => string }) {
  const active = useSyncExternalStore(waveView.subscribe, () => activeCursorOf(waveView.get()))
  return <span className="cur active">{active ? `${active.name}: ${fmt(active.t)}` : '—'}</span>
}

/** Header of the value column: names the cursor whose time the values are read at. */
function ValueHeader({ waveView, width }: { waveView: WaveView; width: number }) {
  const name = useSyncExternalStore(waveView.subscribe, () => activeCursorOf(waveView.get())?.name)
  const text = name ? `Value @${name}` : 'Value'
  return (
    <div className="value-head" style={{ width }} title={text}>
      {text}
    </div>
  )
}

export default function Waveform({ data, waves, onWavesChange, title, forced, onForce, onNoForce, onInsertDivider, onRenameDivider, onGroup, onRenameGroup, cursors: sessionCursors, onCursorsChange, onExportImage, imageSource, control, instance, ports }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rulerRef = useRef<HTMLCanvasElement>(null)
  const areaRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 600, h: 300 })
  const storeRef = useRef<WaveView | null>(null)
  const waveView = (storeRef.current ??= createWaveView())
  const [selection, setSelection] = useState(sel.EMPTY)
  const [menu, setMenu] = useState<{ x: number; y: number; row: number } | null>(null)
  const [showObjects, setShowObjects] = useState(true)
  const [searchOpen, setSearchOpen] = useState(false)
  const { nameW, valueW, setWidths, startResize } = useColumnWidths()

  // Time measurement (services/perf.ts): counters of the current cursor drag and the data already
  // reported as painted. Only touched while measurement is on.
  const dragStats = useRef({ moves: 0, renders: 0, draws: 0, drawMs: 0, drawMax: 0 })
  const paintedData = useRef<VcdData | null>(null)
  if (perfEnabled()) dragStats.current.renders++

  const byKey = useMemo(() => items.indexSignals(data), [data])
  const rows = useMemo(() => items.buildRows(waves, byKey), [waves, byKey])
  const layout = useMemo(() => items.rowLayout(rows), [rows])

  // The selection holds row indexes: when the list changes (remove, move, expand, new signals),
  // carry it to the same rows of the new list before anything reads it.
  const [selectionRows, setSelectionRows] = useState(rows)
  if (selectionRows !== rows) {
    setSelectionRows(rows)
    setSelection(sel.remap(selection, selectionRows.map((r) => r.key), rows.map((r) => r.key)))
  }
  /** the row used by what takes a single signal: edge jumps, cursor snap, expand, force */
  const anchorRow = selection.anchor !== null ? rows[selection.anchor] : undefined
  /** item indexes (`wi`) of the selected rows; a bit row stands for its whole bus */
  const selectedItems = useMemo(() => {
    const wis = new Set<number>()
    for (const r of selection.rows) if (rows[r]) wis.add(rows[r].wi)
    return wis
  }, [selection, rows])
  const ts = data?.timescaleFs ?? 1
  const end = displayEnd(data)
  const fmt = useCallback((t: number) => formatTime(t * ts), [ts])

  const fit = useCallback(() => waveView.set({ view: fitView(end, size.w) }), [waveView, end, size.w])
  const zoomAt = useCallback(
    (factor: number, x?: number) => waveView.set({ view: zoomView(waveView.get().view, factor, x ?? size.w / 2, end) }),
    [waveView, size.w, end]
  )

  // report cursor changes to the caller; the store notifies on zoom and scroll too, hence the comparison
  useEffect(() => {
    let last = waveView.get().cursors
    return waveView.subscribe(() => {
      const list = waveView.get().cursors
      if (list === last) return
      last = list
      onCursorsChange?.(list)
    })
  }, [waveView, onCursorsChange])

  useEffect(() => {
    if (sessionCursors) waveView.set({ cursors: sessionCursors, activeCursor: sessionCursors[0]?.id ?? null })
  }, [sessionCursors, waveView])

  // fit when a run produced a different length; cursors beyond the new end stay in the list (the painter skips them)
  const lastData = useRef<VcdData | null>(null)
  useEffect(() => {
    if (data && data !== lastData.current) {
      const prevEnd = lastData.current?.endTime
      lastData.current = data
      if (prevEnd === undefined || prevEnd !== data.endTime) fit()
    }
  }, [data, fit])

  useLayoutEffect(() => {
    const el = areaRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    setSize({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [showObjects, !!data])

  // ---------- drawing ----------
  // The painter reads the store when the frame runs; what comes from React (size, rows, selection)
  // is captured here, so a change of any of them also asks for a frame.
  const paint = useRef(() => {})
  const frame = useRef(0)
  const scheduleDraw = useCallback(() => {
    // one paint per frame, however many store changes arrive before it
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      paint.current()
    })
  }, [])

  useEffect(() => {
    paint.current = () => {
      if (!canvasRef.current || !rulerRef.current) return
      const { view, cursors, activeCursor, scrollTop } = waveView.get()
      const scene = {
        wave: canvasRef.current,
        ruler: rulerRef.current,
        width: size.w,
        height: size.h,
        view,
        rows,
        layout,
        scrollTop,
        selected: selection.rows,
        cursors,
        activeCursor,
        end,
        timescaleFs: ts
      }
      time('draw', () => drawWaves(scene))
      if (!perfEnabled()) return
      const drawMs = lastMs('draw')
      const s = dragStats.current
      s.draws++
      s.drawMs += drawMs
      s.drawMax = Math.max(s.drawMax, drawMs)
      // `rows` is rebuilt whenever `data` changes, so this effect always sees the current data
      if (data && paintedData.current !== data) {
        paintedData.current = data
        const sinceLoad = sinceMark('first-draw')
        if (sinceLoad !== null) perfLog(`first-draw ${formatMs(sinceLoad)} ms`)
      }
    }
    scheduleDraw()
  }, [size, rows, layout, selection, end, ts, waveView, scheduleDraw])

  useEffect(() => {
    const unsubscribe = waveView.subscribe(scheduleDraw)
    return () => {
      unsubscribe()
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
  }, [waveView, scheduleDraw])

  // ---------- image export ----------
  // No dependency list: the function reads rows, sizes and widths, so every render hands over a fresh one.
  useEffect(() => {
    if (!imageSource) return
    imageSource.current = (background) => {
      // a hidden wave window (another tab is shown) measures 0 × 0
      if (!data || size.w <= 0 || size.h <= 0) return null
      const { view, cursors, activeCursor, scrollTop } = waveView.get()
      return waveImagePng({
        rows,
        layout,
        nameW,
        valueW,
        width: size.w,
        height: size.h,
        view,
        scrollTop,
        cursors,
        activeCursor,
        end,
        timescaleFs: ts,
        forced,
        background,
        // twice the resolution of the screen, so that the image stays sharp in a document
        pixelRatio: 2 * (window.devicePixelRatio || 1)
      })
    }
    return () => {
      imageSource.current = null
    }
  })

  // ---------- control from the Transcript ----------
  // No dependency list, as above: the actions read the size and the end of the current data.
  useEffect(() => {
    if (!control) return
    control.current = {
      zoomFull: fit,
      zoomIn: () => zoomAt(0.5),
      zoomOut: () => zoomAt(2),
      // a hidden wave window measures 0: the same minimum width as `fitView`
      zoomRange: (fromFs, toFs) => waveView.set({ view: { start: fromFs / ts, scale: (toFs - fromFs) / ts / Math.max(50, size.w) } }),
      cursorTimeFs: () => {
        const cursor = activeCursorOf(waveView.get())
        return cursor ? cursor.t * ts : null
      }
    }
    return () => {
      control.current = null
    }
  })

  // ---------- mouse ----------
  const timeAtX = (x: number) => {
    const { view } = waveView.get()
    return Math.max(0, Math.min(end, view.start + x * view.scale))
  }
  const snap = (t: number, row: number | null) => snapToEdge(t, row !== null ? rows[row]?.sig : undefined, waveView.get().view.scale)

  const onCanvasDown = (e: React.MouseEvent) => {
    const rect = (e.target as HTMLElement).getBoundingClientRect()
    const x = e.clientX - rect.left
    const rowIdx = items.rowAt(layout, e.clientY - rect.top + waveView.get().scrollTop)
    const onRuler = e.target === rulerRef.current
    const row = !onRuler && rowIdx >= 0 ? rowIdx : null
    // Ctrl+click adds or takes out the row; any other click on a row selects only it
    const next = row === null ? selection : e.ctrlKey || e.metaKey ? sel.toggle(selection, row) : sel.click(row)
    if (next !== selection) setSelection(next)
    // the cursor snaps to the edges of the anchor row; outside the rows (ruler, empty area) it does not snap
    const snapRow = row !== null ? next.anchor : null
    const t = snap(timeAtX(x), snapRow)
    const state = waveView.get()
    const list = state.cursors
    const active = activeCursorOf(state)
    /** the cursor that follows the mouse while the button is down */
    let dragged: string | null = null
    if (e.shiftKey || e.button === 2) {
      // measuring gesture: the second cursor goes to the click and the active one stays
      if (list.length < 2) {
        const next = addCursor(list, t)
        waveView.set({ cursors: next, activeCursor: active?.id ?? next[next.length - 1].id })
      } else waveView.set({ cursors: moveCursor(list, list[1].id, t) })
    } else {
      // only the cursors on screen can be picked; one beyond the end of the run is not painted
      const hit = cursorNear(list.filter((c) => c.t <= end), timeAtX(x), CURSOR_GRAB_PX * state.view.scale)
      if (hit) {
        dragged = hit.id
        waveView.set({ activeCursor: hit.id })
      } else if (active) {
        dragged = active.id
        waveView.set({ cursors: moveCursor(list, active.id, t) })
      } else {
        const next = addCursor(list, t)
        dragged = next[next.length - 1].id
        waveView.set({ cursors: next, activeCursor: dragged })
      }
    }
    if (e.button === 0 && dragged !== null) {
      const id = dragged
      const stats = dragStats.current
      if (perfEnabled()) Object.assign(stats, { moves: 0, renders: 0, draws: 0, drawMs: 0, drawMax: 0 })
      const move = (ev: MouseEvent) => {
        // the click itself may render once (row selection); count only what the movement causes
        if (perfEnabled() && stats.moves++ === 0) stats.renders = 0
        waveView.set({ cursors: moveCursor(waveView.get().cursors, id, snap(timeAtX(ev.clientX - rect.left), snapRow)) })
      }
      const up = () => {
        window.removeEventListener('mousemove', move)
        window.removeEventListener('mouseup', up)
        if (perfEnabled() && stats.moves) {
          const avg = stats.draws ? stats.drawMs / stats.draws : 0
          perfLog(`drag ${stats.moves} moves · ${stats.renders} renders · draw avg ${formatMs(avg)} ms · max ${formatMs(stats.drawMax)} ms`)
        }
      }
      window.addEventListener('mousemove', move)
      window.addEventListener('mouseup', up)
    }
  }

  const onWheel = (e: React.WheelEvent) => {
    const rect = areaRef.current!.getBoundingClientRect()
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      zoomAt(Math.exp(e.deltaY * 0.01), e.clientX - rect.left)
    } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      const v = waveView.get().view
      waveView.set({ view: { ...v, start: Math.max(0, v.start + d * v.scale) } })
    }
  }

  // native non-passive listener so ctrl+wheel (pinch) can be prevented
  useEffect(() => {
    const el = areaRef.current
    if (!el) return
    const h = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) e.preventDefault()
    }
    el.addEventListener('wheel', h, { passive: false })
    return () => el.removeEventListener('wheel', h)
  }, [showObjects, !!data])

  // ---------- search ----------
  /** Open the search bar; when it is already open, put the focus back on its field. */
  const openSearch = () => {
    if (!data) return
    if (searchOpen) rootRef.current?.querySelector<HTMLElement>('.wave-search input, .wave-search select')?.focus()
    else setSearchOpen(true)
  }
  /** Close the search bar and give the focus back to the wave window, so that its keys keep working. */
  const closeSearch = () => {
    setSearchOpen(false)
    rootRef.current?.focus()
  }

  /**
   * Take the active cursor to time `t` (creating the first cursor when there is none) and move the
   * view, keeping the zoom, when `t` is outside it. Returns false when the cursor is locked.
   */
  const gotoTime = (t: number): boolean => {
    const state = waveView.get()
    const active = activeCursorOf(state)
    if (active?.locked) return false
    const cursors = active ? moveCursor(state.cursors, active.id, t) : addCursor(state.cursors, t)
    waveView.set({ cursors, activeCursor: active?.id ?? cursors[cursors.length - 1].id, view: revealTime(state.view, t, size.w) })
    return true
  }

  /** Select only row `row` and scroll the list just enough to show it. */
  const selectRow = (row: number) => {
    setSelection(sel.click(row))
    const el = scrollRef.current
    const at = layout.rows[row]
    if (!el || !at) return
    if (at.top < el.scrollTop) el.scrollTop = at.top
    else if (at.top + at.height > el.scrollTop + el.clientHeight) el.scrollTop = at.top + at.height - el.clientHeight
  }

  // ---------- keyboard ----------
  /** Remove every selected item. The selection follows the list, so it ends empty. */
  const removeSelected = () => {
    if (selectedItems.size) onWavesChange(items.removeItems(waves, selectedItems))
  }

  const select = (row: number, mode: SelectMode) =>
    setSelection(mode === 'range' ? sel.range(selection, row) : mode === 'toggle' ? sel.toggle(selection, row) : sel.click(row))

  const onKey = (e: React.KeyboardEvent) => {
    // before the test below: Ctrl+F also works while typing in a field of the wave window
    if ((e.ctrlKey || e.metaKey) && (e.key === 'f' || e.key === 'F')) {
      e.preventDefault()
      openSearch()
      return
    }
    if (e.target instanceof HTMLInputElement) return
    const active = anchorRow
    const cursor = activeCursorOf(waveView.get())
    if ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A')) setSelection(sel.all(selection, rows.length))
    else if ((e.key === 'Delete' || e.key === 'Backspace') && selection.rows.size) removeSelected()
    else if (e.key === 'Escape' && searchOpen) closeSearch()
    else if (e.key === 'f' || e.key === 'F') fit()
    else if (e.key === 'Enter' && active?.kind === 'group') onWavesChange(items.toggleGroup(waves, active.id))
    else if ((e.key === 'Enter' || e.key === ' ') && active && active.bit === null && (active.sig?.width ?? 1) > 1) onWavesChange(items.toggleExpand(waves, active.wi))
    else if (e.key === 'i' || e.key === '+' || e.key === '=') zoomAt(0.5)
    else if (e.key === 'o' || e.key === '-') zoomAt(2)
    else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && selection.lead !== null)
      setSelection(sel.step(selection, e.key === 'ArrowUp' ? -1 : 1, rows.length, e.shiftKey))
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && active && cursor) {
      if (!active.sig) return
      const t = findEdge(active.sig, cursor.t, e.key === 'ArrowRight' ? 1 : -1, 'any')
      if (t !== null) gotoTime(t)
    } else return
    e.preventDefault()
  }

  const addSignals = (sigs: VcdSignal[]) => {
    const next = items.addSignals(waves, sigs)
    if (next !== waves) onWavesChange(next)
  }

  /** Signals dragged from the Objects panel were dropped on the signal list: insert them before the row under the mouse, or at the end below the rows. */
  const onDropSignals = (e: React.DragEvent<HTMLDivElement>) => {
    const text = e.dataTransfer.getData(SIGNALS_DRAG_TYPE)
    if (!text) return
    e.preventDefault()
    const keys: string[] = JSON.parse(text)
    const sigs = keys.flatMap((k) => byKey.get(k) ?? [])
    const el = e.currentTarget
    const row = rows[items.rowAt(layout, e.clientY - el.getBoundingClientRect().top + el.scrollTop)]
    const next = items.insertSignals(waves, sigs, row?.wi)
    if (next !== waves) onWavesChange(next)
  }

  const menuWi = menu ? rows[menu.row]?.wi : undefined
  const menuItem = menuWi !== undefined ? items.itemAt(waves, menuWi) : undefined
  const groupSelected = () => onGroup([...selectedItems])

  return (
    <div className="wave" ref={rootRef} tabIndex={0} onKeyDown={onKey} onClick={() => setMenu(null)}>
      <div className="wave-toolbar">
        <button title="Show/hide objects (signals browser)" className={showObjects ? 'on' : ''} onClick={() => setShowObjects((s) => !s)}>
          <ListIcon /> Objects
        </button>
        <span className="sep" />
        <button title="Zoom in (I)" onClick={() => zoomAt(0.5)}><PlusIcon /></button>
        <button title="Zoom out (O)" onClick={() => zoomAt(2)}><MinusIcon /></button>
        <button title="Zoom full (F)" onClick={fit}><FitIcon /> Fit</button>
        <ZoomCursorsButton waveView={waveView} width={size.w} />
        <button title="Find a signal, a value or an edge (Ctrl+F)" className={'find' + (searchOpen ? ' on' : '')} onClick={() => (searchOpen ? closeSearch() : openSearch())} disabled={!data}>
          <SearchIcon /> Find
        </button>
        <button title="Export the visible waves as a PNG image" className="export" onClick={onExportImage} disabled={!data}>
          <ImageIcon /> Image
        </button>
        <span className="sep" />
        <CursorReadout waveView={waveView} fmt={fmt} />
        <span className="spacer" />
        <span className="dim">{title}</span>
      </div>
      {!data ? (
        <div className="empty">No waveform loaded. Compile, choose a top-level testbench and press Run — or open a .vcd file.</div>
      ) : (
        <>
        {searchOpen && (
          <SearchBar rows={rows} anchor={selection.anchor} sig={anchorRow?.sig} waveView={waveView} onSelectRow={selectRow} onGoto={gotoTime} onClose={closeSearch} />
        )}
        <div className="wave-body">
          {showObjects && <ObjectsPanel data={data} instance={instance} ports={ports} waveView={waveView} onAdd={addSignals} />}
          <div className="wave-grid">
            <div className="wave-head">
              <div style={{ width: nameW, position: 'relative' }}>
                Signal
                <span className="col-split" title="Drag to resize" onMouseDown={startResize('name')} onDoubleClick={() => setWidths([NAME_W, valueW])} />
              </div>
              <ValueHeader waveView={waveView} width={valueW} />
            </div>
            <div
              className="wave-scroll"
              ref={scrollRef}
              onScroll={(e) => waveView.set({ scrollTop: (e.target as HTMLDivElement).scrollTop })}
              onDragOver={(e) => e.dataTransfer.types.includes(SIGNALS_DRAG_TYPE) && e.preventDefault()}
              onDrop={onDropSignals}
            >
              <SignalList
                rows={rows}
                layout={layout}
                nameW={nameW}
                valueW={valueW}
                selected={selection.rows}
                anchor={selection.anchor}
                waveView={waveView}
                forced={forced}
                onSelect={select}
                onMenu={(row, x, y) => {
                  // the menu acts on the whole selection when opened on one of its rows, and that
                  // row becomes the active one; opened elsewhere, it selects only the clicked row
                  setSelection(selection.rows.has(row) ? { ...selection, anchor: row, lead: row } : sel.click(row))
                  setMenu({ x, y, row })
                }}
                onToggleExpand={(wi) => onWavesChange(items.toggleExpand(waves, wi))}
                onToggleGroup={(id) => onWavesChange(items.toggleGroup(waves, id))}
                onMove={(fromRow, to) => {
                  // dragging a selected row takes the whole selection along
                  const from = selection.rows.has(fromRow) ? selectedItems : [rows[fromRow].wi]
                  const next = items.moveItems(waves, from, to)
                  if (next !== waves) onWavesChange(next)
                }}
              />
            </div>
          </div>
          <div
            className="wave-split"
            title="Drag to resize the signal list (double-click: default)"
            onMouseDown={startResize('total')}
            onDoubleClick={() => setWidths([NAME_W, VALUE_W])}
          />
          <div className="wave-canvas-col">
            <canvas ref={rulerRef} className="ruler" onMouseDown={onCanvasDown} />
            <div className="wave-area" ref={areaRef} onWheel={onWheel} onContextMenu={(e) => e.preventDefault()}>
              <canvas
                ref={canvasRef}
                onMouseDown={onCanvasDown}
                onWheel={(e) => {
                  if (!(e.ctrlKey || e.metaKey) && Math.abs(e.deltaY) >= Math.abs(e.deltaX) && !e.shiftKey && scrollRef.current) {
                    scrollRef.current.scrollTop += e.deltaY
                  }
                }}
              />
            </div>
          </div>
        </div>
        <CursorPanel
          waveView={waveView}
          fmt={fmt}
          timescaleFs={ts}
          centerTime={() => {
            const { view } = waveView.get()
            return Math.round(Math.max(0, Math.min(end, view.start + (size.w / 2) * view.scale)))
          }}
        />
        </>
      )}
      {menu && menuItem?.kind === 'divider' && (
        <WaveContextMenu
          kind="divider"
          x={menu.x}
          y={menu.y}
          count={selectedItems.size}
          onRename={() => onRenameDivider(menuItem.id, menuItem.label)}
          onGroup={groupSelected}
          onRemove={removeSelected}
          onClose={() => setMenu(null)}
        />
      )}
      {menu && menuItem?.kind === 'group' && menuWi !== undefined && (
        <WaveContextMenu
          kind="group"
          x={menu.x}
          y={menu.y}
          onRename={() => onRenameGroup(menuItem.id, menuItem.name)}
          onUngroup={() => onWavesChange(items.ungroup(waves, menuItem.id))}
          onRemove={() => onWavesChange(items.removeItem(waves, menuWi))}
          onClose={() => setMenu(null)}
        />
      )}
      {menu && menuItem?.kind === 'signal' && menuWi !== undefined && (
        <WaveContextMenu
          kind="signal"
          x={menu.x}
          y={menu.y}
          count={selectedItems.size}
          radix={menuItem.radix}
          color={menuItem.color ?? DEFAULT_WAVE_COLOR}
          height={menuItem.height ?? 'normal'}
          forced={!!forced?.has(menuItem.key)}
          onForce={onForce && (() => onForce(menuItem.key, byKey.get(menuItem.key)?.width ?? 1))}
          onNoForce={onNoForce && (() => onNoForce(menuItem.key))}
          onRadix={(radix) => onWavesChange(items.styleItems(waves, selectedItems, { radix }))}
          onColor={(color) => onWavesChange(items.styleItems(waves, selectedItems, { color }))}
          onHeight={(height) => onWavesChange(items.styleItems(waves, selectedItems, { height }))}
          onRadixAll={() => onWavesChange(items.setRadixAll(waves, menuItem.radix))}
          onInsertDivider={() => onInsertDivider(menuWi)}
          onGroup={groupSelected}
          onRemove={removeSelected}
          onClose={() => setMenu(null)}
        />
      )}
    </div>
  )
}
