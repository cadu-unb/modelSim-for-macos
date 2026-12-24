/**
 * Painting of the wave window on two canvases (ruler and signals). Stateless: everything it
 * needs comes in `WaveScene`, so it can be changed without touching the React component.
 */
import { formatValue } from '@shared/waveform/radix'
import { visibleSpans } from '@shared/waveform/spans'
import { formatTime } from '@shared/waveform/time'
import type { Cursor } from './cursors'
import { DEFAULT_WAVE_COLOR, MONO_FONT, WAVE_COLORS, waveColor, type WaveColor } from './theme'
import { rulerStep, type View } from './timeAxis'
import { rowAt, type Row, type RowLayout } from './waveItems'

export const RULER_H = 28

/** Colors of one painting of the waves. `COLORS` is the one of the screen; the image export has a light one too. */
export interface WavePalette {
  bg: string
  grid: string
  /** trace of a signal without a color of its own; always `signals[DEFAULT_WAVE_COLOR]` */
  wave: string
  /** the same trace when its row is selected */
  waveSel: string
  divider: string
  group: string
  x: string
  z: string
  u: string
  text: string
  ruler: string
  rulerText: string
  /** tick marks of the ruler */
  tick: string
  /** area after the last simulated time */
  beyond: string
  cursorActive: string
  cursor: string
  /** text of the cursor label, over the color of its cursor */
  cursorText: string
  /** trace color of each name a signal can have chosen */
  signals: Record<WaveColor, string>
}

export const COLORS: WavePalette = {
  bg: '#000000',
  grid: '#1c2a1c',
  wave: WAVE_COLORS[DEFAULT_WAVE_COLOR],
  waveSel: '#9dffad',
  divider: '#1b211b',
  group: '#161c26',
  x: '#ff4040',
  z: '#ffd24a',
  u: '#ff7a3d',
  text: '#e8ffe8',
  ruler: '#141414',
  rulerText: '#bdbdbd',
  tick: '#555',
  beyond: '#0b0b0b',
  cursorActive: '#ffe14d',
  cursor: '#4dd8ff',
  cursorText: '#000',
  signals: WAVE_COLORS
}
/** dash pattern of the line of a locked cursor */
const LOCKED_DASH = [4, 3]

export interface WaveScene {
  wave: HTMLCanvasElement
  ruler: HTMLCanvasElement
  /** CSS pixel size of the signal area */
  width: number
  height: number
  view: View
  rows: Row[]
  /** vertical position of each row (`rowLayout(rows)`) */
  layout: RowLayout
  scrollTop: number
  /** indexes of the selected rows */
  selected: ReadonlySet<number>
  cursors: Cursor[]
  /** id of the active cursor, painted apart; null = none */
  activeCursor: string | null
  /** last displayed time (VCD units) */
  end: number
  timescaleFs: number
  /** colors to paint with; absent = the ones of the screen (`COLORS`) */
  palette?: WavePalette
  /** device pixels per CSS pixel of the canvases; absent = the one of the screen */
  pixelRatio?: number
}

const isMeta = (v: string) => /[^01HLhl]/.test(v)

/** Color that marks an undefined scalar value (`Z`, `U`, `X`…); null for a defined one, drawn in the color of its signal. */
function scalarMetaColor(v: string, C: WavePalette): string | null {
  const c = v.toUpperCase()
  if (c === 'Z') return C.z
  if (c === 'U') return C.u
  if (c === '1' || c === '0' || c === 'H' || c === 'L') return null
  return C.x
}

/** Resize a canvas backing store to `w`×`h` CSS pixels at the screen's pixel ratio. */
function fitCanvas(c: HTMLCanvasElement, w: number, h: number, dpr: number) {
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
    c.width = Math.round(w * dpr)
    c.height = Math.round(h * dpr)
    c.style.width = `${w}px`
    c.style.height = `${h}px`
  }
}

/** Paint the ruler and the visible rows (waves, divider and group bands, selection, cursors) of `scene`. */
export function drawWaves(scene: WaveScene) {
  const { wave: cv, ruler: rc, view, rows, layout, scrollTop, selected, cursors, activeCursor, end: endTime, timescaleFs: ts } = scene
  const C = scene.palette ?? COLORS
  const dpr = scene.pixelRatio ?? (window.devicePixelRatio || 1)
  const W = scene.width
  const H = Math.max(0, scene.height)
  fitCanvas(cv, W, H, dpr)
  fitCanvas(rc, W, RULER_H, dpr)
  const g = cv.getContext('2d')!
  const r = rc.getContext('2d')!
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  r.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.fillStyle = C.bg
  g.fillRect(0, 0, W, H)
  r.fillStyle = C.ruler
  r.fillRect(0, 0, W, RULER_H)

  const toX = (t: number) => (t - view.start) / view.scale
  const t0 = view.start
  const t1 = view.start + W * view.scale

  // ruler + grid
  // ticks are whole multiples of the VCD time unit (no sub-unit labels like 0.6000000001 fs)
  const step = rulerStep(view, ts)
  r.font = '11px ' + MONO_FONT
  r.textBaseline = 'top'
  g.strokeStyle = C.grid
  g.lineWidth = 1
  for (let i = Math.ceil(t0 / step), t = i * step; t <= t1; i++, t = i * step) {
    const x = Math.round(toX(t)) + 0.5
    r.strokeStyle = C.tick
    r.beginPath()
    r.moveTo(x, RULER_H - 8)
    r.lineTo(x, RULER_H)
    r.stroke()
    r.fillStyle = C.rulerText
    r.fillText(formatTime(t * ts), x + 3, 4)
    g.beginPath()
    g.moveTo(x, 0)
    g.lineTo(x, H)
    g.stroke()
  }
  const endX = toX(endTime)
  if (endX < W) {
    g.fillStyle = C.beyond
    g.fillRect(Math.max(0, endX), 0, W - Math.max(0, endX), H)
  }

  // rows
  g.font = '12px ' + MONO_FONT
  g.textBaseline = 'middle'
  // scrolled past the last row (the list has spare space at its end): nothing to paint
  const first = scrollTop < layout.height ? Math.max(0, rowAt(layout, scrollTop)) : rows.length
  for (let i = first; i < rows.length && layout.rows[i].top < scrollTop + H; i++) {
    const row = rows[i]
    const yTop = layout.rows[i].top - scrollTop
    const rowH = layout.rows[i].height
    // dividers and group headers are bands without a wave
    if (row.kind !== 'signal') {
      g.fillStyle = row.kind === 'group' ? C.group : C.divider
      g.fillRect(0, yTop, W, rowH)
    }
    const sel = selected.has(i)
    if (sel) {
      g.fillStyle = 'rgba(70,110,180,0.18)'
      g.fillRect(0, yTop, W, rowH)
    }
    if (!row.sig) continue
    const sig = row.sig
    const ch = sig.changes
    if (!ch.length) continue
    const hi = yTop + 4
    const lo = yTop + rowH - 4
    const mid = (hi + lo) / 2
    const scalar = sig.width === 1 && sig.kind !== 'real'
    // color of the defined values of this row; undefined ones keep their own colors below.
    // Only the default color has a lighter shade for a selected row: the others rely on the thicker line.
    const chosen = row.kind === 'signal' ? waveColor(row.color, C.signals) : C.wave
    const wave = sel && chosen === C.wave ? C.waveSel : chosen
    g.lineWidth = sel ? 1.6 : 1.1
    // the number of spans follows the width of the canvas, not the number of changes of the signal
    const spans = visibleSpans(ch, t0, t1, view.scale, endTime)
    for (let n = 0; n < spans.length; n++) {
      const { x0, x1, v, dense } = spans[n]
      // sub-pixel activity: one block
      if (dense) {
        g.fillStyle = chosen
        g.globalAlpha = 0.55
        g.fillRect(x0, hi, Math.max(1, x1 - x0), lo - hi)
        g.globalAlpha = 1
        continue
      }
      if (scalar) {
        const metaCol = scalarMetaColor(v, C)
        const col = metaCol ?? wave
        g.strokeStyle = col
        const c = v.toUpperCase()
        g.beginPath()
        if (c === '1' || c === 'H') {
          g.moveTo(x0, hi)
          g.lineTo(x1, hi)
        } else if (c === '0' || c === 'L') {
          g.moveTo(x0, lo)
          g.lineTo(x1, lo)
        } else if (c === 'Z') {
          g.moveTo(x0, mid)
          g.lineTo(x1, mid)
        } else {
          g.fillStyle = col
          g.globalAlpha = 0.25
          g.fillRect(x0, hi, x1 - x0, lo - hi)
          g.globalAlpha = 1
          g.moveTo(x0, hi)
          g.lineTo(x1, hi)
          g.moveTo(x0, lo)
          g.lineTo(x1, lo)
        }
        g.stroke()
        // edge to next value
        const next = spans[n + 1]
        if (next) {
          const xn = Math.round(next.x0) + 0.5
          g.strokeStyle = scalarMetaColor(next.v, C) === null && metaCol === null ? wave : C.x
          g.beginPath()
          g.moveTo(xn, hi)
          g.lineTo(xn, lo)
          g.stroke()
        }
      } else {
        const meta = sig.kind !== 'real' && isMeta(v)
        const allZ = /^z+$/i.test(v)
        const col = allZ ? C.z : meta ? (/^u+$/i.test(v) ? C.u : C.x) : wave
        g.strokeStyle = col
        const s = Math.min(3, (x1 - x0) / 2)
        g.beginPath()
        if (allZ) {
          g.moveTo(x0, mid)
          g.lineTo(x1, mid)
        } else {
          g.moveTo(x0, mid)
          g.lineTo(x0 + s, hi)
          g.lineTo(x1 - s, hi)
          g.lineTo(x1, mid)
          g.lineTo(x1 - s, lo)
          g.lineTo(x0 + s, lo)
          g.closePath()
          if (meta) {
            g.fillStyle = col
            g.globalAlpha = 0.2
            g.fill()
            g.globalAlpha = 1
          }
        }
        g.stroke()
        const label = sig.kind === 'real' ? v : formatValue(v, row.radix)
        const visL = Math.max(x0, 0) + s + 3
        const visR = Math.min(x1, W) - s - 3
        const avail = visR - visL
        if (avail > 8) {
          let text = label
          let tw = g.measureText(text).width
          if (tw > avail) {
            while (text.length > 1 && g.measureText(text + '…').width > avail) text = text.slice(0, -1)
            text += '…'
            tw = g.measureText(text).width
            if (tw > avail) text = ''
          }
          if (text) {
            g.fillStyle = C.text
            g.fillText(text, visL + (avail - tw) / 2, mid + 0.5)
          }
        }
      }
    }
  }

  // cursors: the others first, so the active one is painted over them
  const drawCursor = (c: Cursor, color: string) => {
    // a cursor left beyond the end of a shorter run is kept in the list but not shown
    if (c.t > endTime) return
    const x = Math.round(toX(c.t)) + 0.5
    if (x < -1 || x > W + 1) return
    g.strokeStyle = color
    g.lineWidth = 1
    g.setLineDash(c.locked ? LOCKED_DASH : [])
    g.beginPath()
    g.moveTo(x, 0)
    g.lineTo(x, H)
    g.stroke()
    g.setLineDash([])
    const label = `${c.name}: ${formatTime(c.t * ts)}`
    r.font = 'bold 11px ' + MONO_FONT
    const tw = r.measureText(label).width + 8
    const bx = Math.min(Math.max(0, x - tw / 2), W - tw)
    r.fillStyle = color
    r.fillRect(bx, RULER_H - 14, tw, 14)
    r.fillStyle = C.cursorText
    r.textBaseline = 'middle'
    r.fillText(label, bx + 4, RULER_H - 7)
    r.textBaseline = 'top'
  }
  for (const c of cursors) if (c.id !== activeCursor) drawCursor(c, C.cursor)
  const active = cursors.find((c) => c.id === activeCursor)
  if (active) drawCursor(active, C.cursorActive)
}
