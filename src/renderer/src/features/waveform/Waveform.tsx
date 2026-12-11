/**
 * Wave window: toolbar, Objects panel, signal list and the canvas with ruler and cursors.
 * State that must survive a new simulation (the signal list) is owned by the caller via
 * `waves` / `onWavesChange`; the selection lives here. Zoom, cursors and scroll live in a
 * `waveView` store outside React: changing them repaints the canvas without rendering this component.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { formatTime } from '@shared/waveform/time'
import type { VcdData, VcdSignal } from '@shared/waveform/vcd'
import { formatMs, lastMs, perfEnabled, perfLog, sinceMark, time } from '../../services/perf'
import { CursorsIcon, FitIcon, ListIcon, MinusIcon, PlusIcon } from '../../ui/icons'
import { drawWaves, ROW_H } from './draw'
import ObjectsPanel from './ObjectsPanel'
import SignalList from './SignalList'
import { displayEnd, edgeFrom, fitView, snapToEdge, viewBetween, zoomView } from './timeAxis'
import { NAME_W, VALUE_W, useColumnWidths } from './useColumnWidths'
import WaveContextMenu from './WaveContextMenu'
import * as items from './waveItems'
import type { WaveItem } from './waveItems'
import { createWaveView, type WaveView } from './waveView'

interface Props {
  data: VcdData | null
  waves: WaveItem[]
  onWavesChange: (w: WaveItem[]) => void
  title?: string
  /** keys of signals driven by `force` */
  forced?: Set<string>
  onForce?: (key: string, width: number) => void
  onNoForce?: (key: string) => void
}

/** Toolbar button that zooms to the interval between the cursors; disabled until both are placed apart. */
function ZoomCursorsButton({ waveView, width }: { waveView: WaveView; width: number }) {
  const [a, b] = useSyncExternalStore(waveView.subscribe, () => waveView.get().cursors)
  const apart = a !== null && b !== null && a !== b
  return (
    <button title="Zoom between cursors" onClick={() => apart && waveView.set({ view: viewBetween(a, b, width) })} disabled={!apart}>
      <CursorsIcon /> Cursors
    </button>
  )
}

/** Toolbar readout of C1, C2, their distance and the matching frequency; follows the cursors by itself. */
function CursorReadout({ waveView, fmt, timescaleFs }: { waveView: WaveView; fmt: (t: number) => string; timescaleFs: number }) {
  const [a, b] = useSyncExternalStore(waveView.subscribe, () => waveView.get().cursors)
  const delta = a !== null && b !== null ? Math.abs(b - a) : null
  return (
    <>
      <span className="cur c1">C1: {a !== null ? fmt(a) : '—'}</span>
      <span className="cur c2">C2: {b !== null ? fmt(b) : '—'}</span>
      <span className="cur">Δ: {delta !== null ? fmt(delta) : '—'}</span>
      {delta ? <span className="cur dim">({+(1e15 / (delta * timescaleFs) / 1e6).toPrecision(4)} MHz)</span> : null}
    </>
  )
}

export default function Waveform({ data, waves, onWavesChange, title, forced, onForce, onNoForce }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rulerRef = useRef<HTMLCanvasElement>(null)
  const areaRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 600, h: 300 })
  const storeRef = useRef<WaveView | null>(null)
  const waveView = (storeRef.current ??= createWaveView())
  const [selected, setSelected] = useState<number | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number; row: number } | null>(null)
  const [showObjects, setShowObjects] = useState(true)
  const { nameW, valueW, setWidths, startResize } = useColumnWidths()

  // Time measurement (services/perf.ts): counters of the current cursor drag and the data already
  // reported as painted. Only touched while measurement is on.
  const dragStats = useRef({ moves: 0, renders: 0, draws: 0, drawMs: 0, drawMax: 0 })
  const paintedData = useRef<VcdData | null>(null)
  if (perfEnabled()) dragStats.current.renders++

  const byKey = useMemo(() => items.indexSignals(data), [data])
  const rows = useMemo(() => items.buildRows(waves, byKey), [waves, byKey])
  const ts = data?.timescaleFs ?? 1
  const end = displayEnd(data)
  const fmt = useCallback((t: number) => formatTime(t * ts), [ts])

  const fit = useCallback(() => waveView.set({ view: fitView(end, size.w) }), [waveView, end, size.w])
  const zoomAt = useCallback(
    (factor: number, x?: number) => waveView.set({ view: zoomView(waveView.get().view, factor, x ?? size.w / 2, end) }),
    [waveView, size.w, end]
  )

  // fit when a run produced a different length; drop cursors beyond the new end
  const lastData = useRef<VcdData | null>(null)
  useEffect(() => {
    if (data && data !== lastData.current) {
      const prevEnd = lastData.current?.endTime
      lastData.current = data
      if (prevEnd === undefined || prevEnd !== data.endTime) fit()
      const [a, b] = waveView.get().cursors
      waveView.set({ cursors: [a !== null && a <= data.endTime ? a : null, b !== null && b <= data.endTime ? b : null] })
    }
  }, [data, fit, waveView])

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
      const { view, cursors, scrollTop } = waveView.get()
      const scene = {
        wave: canvasRef.current,
        ruler: rulerRef.current,
        width: size.w,
        height: size.h,
        view,
        rows,
        scrollTop,
        selected,
        cursors,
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
  }, [size, rows, selected, end, ts, waveView, scheduleDraw])

  useEffect(() => {
    const unsubscribe = waveView.subscribe(scheduleDraw)
    return () => {
      unsubscribe()
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
  }, [waveView, scheduleDraw])

  // ---------- mouse ----------
  const timeAtX = (x: number) => {
    const { view } = waveView.get()
    return Math.max(0, Math.min(end, view.start + x * view.scale))
  }
  const snap = (t: number, row: number | null) => snapToEdge(t, row !== null ? rows[row]?.sig : undefined, waveView.get().view.scale)

  const onCanvasDown = (e: React.MouseEvent) => {
    const rect = (e.target as HTMLElement).getBoundingClientRect()
    const x = e.clientX - rect.left
    const rowIdx = Math.floor((e.clientY - rect.top + waveView.get().scrollTop) / ROW_H)
    const onRuler = e.target === rulerRef.current
    const row = !onRuler && rowIdx >= 0 && rowIdx < rows.length ? rowIdx : null
    if (row !== null) setSelected(row)
    const t = snap(timeAtX(x), row)
    const [c1, c2] = waveView.get().cursors
    if (e.shiftKey || e.button === 2) waveView.set({ cursors: [c1, t] })
    else waveView.set({ cursors: [t, c2] })
    if (e.button === 0 && !e.shiftKey) {
      // drag C1
      const stats = dragStats.current
      if (perfEnabled()) Object.assign(stats, { moves: 0, renders: 0, draws: 0, drawMs: 0, drawMax: 0 })
      const move = (ev: MouseEvent) => {
        // the click itself may render once (row selection); count only what the movement causes
        if (perfEnabled() && stats.moves++ === 0) stats.renders = 0
        waveView.set({ cursors: [snap(timeAtX(ev.clientX - rect.left), row), waveView.get().cursors[1]] })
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

  // ---------- keyboard ----------
  const removeRow = (row: number) => {
    const wi = rows[row]?.wi
    if (wi === undefined) return
    onWavesChange(items.removeItem(waves, wi))
    setSelected(null)
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return
    const sel = selected !== null ? rows[selected] : undefined
    const [c1, c2] = waveView.get().cursors
    if ((e.key === 'Delete' || e.key === 'Backspace') && selected !== null) removeRow(selected)
    else if (e.key === 'f' || e.key === 'F') fit()
    else if ((e.key === 'Enter' || e.key === ' ') && sel && sel.bit === null && (sel.sig?.width ?? 1) > 1) onWavesChange(items.toggleExpand(waves, sel.wi))
    else if (e.key === 'i' || e.key === '+' || e.key === '=') zoomAt(0.5)
    else if (e.key === 'o' || e.key === '-') zoomAt(2)
    else if (e.key === 'ArrowUp' && selected !== null) setSelected(Math.max(0, selected - 1))
    else if (e.key === 'ArrowDown' && selected !== null) setSelected(Math.min(rows.length - 1, selected + 1))
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && sel && c1 !== null) {
      if (!sel.sig) return
      const t = edgeFrom(sel.sig, c1, e.key === 'ArrowRight' ? 1 : -1)
      if (t !== null) waveView.set({ cursors: [t, c2] })
    } else return
    e.preventDefault()
  }

  const addSignals = (sigs: VcdSignal[]) => {
    const next = items.addSignals(waves, sigs)
    if (next !== waves) onWavesChange(next)
  }

  const menuItem = menu ? waves[rows[menu.row]?.wi ?? -1] : undefined
  const menuWi = menu ? rows[menu.row]?.wi : undefined

  return (
    <div className="wave" tabIndex={0} onKeyDown={onKey} onClick={() => setMenu(null)}>
      <div className="wave-toolbar">
        <button title="Show/hide objects (signals browser)" className={showObjects ? 'on' : ''} onClick={() => setShowObjects((s) => !s)}>
          <ListIcon /> Objects
        </button>
        <span className="sep" />
        <button title="Zoom in (I)" onClick={() => zoomAt(0.5)}><PlusIcon /></button>
        <button title="Zoom out (O)" onClick={() => zoomAt(2)}><MinusIcon /></button>
        <button title="Zoom full (F)" onClick={fit}><FitIcon /> Fit</button>
        <ZoomCursorsButton waveView={waveView} width={size.w} />
        <span className="sep" />
        <CursorReadout waveView={waveView} fmt={fmt} timescaleFs={ts} />
        <span className="spacer" />
        <span className="dim">{title}</span>
      </div>
      {!data ? (
        <div className="empty">No waveform loaded. Compile, choose a top-level testbench and press Run — or open a .vcd file.</div>
      ) : (
        <div className="wave-body">
          {showObjects && <ObjectsPanel data={data} onAdd={addSignals} />}
          <div className="wave-grid">
            <div className="wave-head">
              <div style={{ width: nameW, position: 'relative' }}>
                Signal
                <span className="col-split" title="Drag to resize" onMouseDown={startResize('name')} onDoubleClick={() => setWidths([NAME_W, valueW])} />
              </div>
              <div style={{ width: valueW }}>Value @C1</div>
            </div>
            <div className="wave-scroll" ref={scrollRef} onScroll={(e) => waveView.set({ scrollTop: (e.target as HTMLDivElement).scrollTop })}>
              <SignalList
                rows={rows}
                nameW={nameW}
                valueW={valueW}
                selected={selected}
                waveView={waveView}
                forced={forced}
                onSelect={setSelected}
                onMenu={(row, x, y) => {
                  setSelected(row)
                  setMenu({ x, y, row })
                }}
                onToggleExpand={(wi) => onWavesChange(items.toggleExpand(waves, wi))}
                onMove={(from, to) => {
                  onWavesChange(items.moveItem(waves, from, to))
                  setSelected(null)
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
      )}
      {menu && menuItem && menuWi !== undefined && (
        <WaveContextMenu
          x={menu.x}
          y={menu.y}
          radix={menuItem.radix}
          forced={!!forced?.has(menuItem.key)}
          onForce={onForce && (() => onForce(menuItem.key, byKey.get(menuItem.key)?.width ?? 1))}
          onNoForce={onNoForce && (() => onNoForce(menuItem.key))}
          onRadix={(rx) => onWavesChange(items.setRadix(waves, menuWi, rx))}
          onRadixAll={() => onWavesChange(items.setRadixAll(waves, menuItem.radix))}
          onRemove={() => removeRow(menu.row)}
          onClose={() => setMenu(null)}
        />
      )}
    </div>
  )
}
