/**
 * The wave window as a PNG image (File → Export Wave Image…): signal names, values at the active
 * cursor and the waves under the ruler, as wide as on screen and for the visible stretch of time.
 * `imageRows` decides what is drawn and is pure; `composeWaveImage` paints it on a canvas outside
 * the page. The waves themselves are painted by `draw.ts`. Does not save the file: the bytes go
 * to the main process (see `savePngDialog` in shared/contract.ts).
 */
import type { Cursor } from './cursors'
import { COLORS, drawWaves, RULER_H, type WavePalette } from './draw'
import { MONO_FONT } from './theme'
import type { View } from './timeAxis'
import { isBus, ROW_H, rowName, rowValueText, type Row, type RowLayout } from './waveItems'

/** Background of the exported image: `dark` is the one of the screen, `light` is white with dark traces, for printing. */
export type ImageBackground = 'dark' | 'light'

/** The backgrounds, in the order the export dialog lists them; the first is the default. */
export const IMAGE_BACKGROUNDS: ImageBackground[] = ['dark', 'light']

/** One row of the image: what the name and value columns show for it and where it goes. */
export interface ImageRow {
  /** index of the row in the list given to `imageRows`; everything else about the row is read there */
  index: number
  /** name as the list shows it (see `rowName`) */
  name: string
  /** value at the cursor as the value column shows it; empty for dividers, groups and without a cursor */
  value: string
  /** CSS pixels from the top of the rows area of the image; negative for a row cut by the scroll */
  top: number
  /** CSS pixels */
  height: number
}

/**
 * Rows that appear in the image, top to bottom, with their texts and vertical positions.
 * `cursor` is the time (VCD units) the values are read at, or null for none. With `scrollTop` and
 * `height` (CSS pixels) only the rows inside that window of the list come back, positioned from
 * its top; without them, every row.
 */
export function imageRows(rows: Row[], layout: RowLayout, cursor: number | null, scrollTop = 0, height = Infinity): ImageRow[] {
  const out: ImageRow[] = []
  for (let i = 0; i < rows.length; i++) {
    const at = layout.rows[i]
    if (at.top + at.height <= scrollTop) continue
    if (at.top >= scrollTop + height) break
    out.push({ index: i, name: rowName(rows[i]), value: rowValueText(rows[i], cursor), top: at.top - scrollTop, height: at.height })
  }
  return out
}

/** Everything `composeWaveImage` needs: the state of the wave window at the moment of the export. */
export interface WaveImageSpec {
  rows: Row[]
  /** vertical position of each row (`rowLayout(rows)`) */
  layout: RowLayout
  /** widths of the name and value columns, in CSS pixels */
  nameW: number
  valueW: number
  /** size of the waves area on screen, in CSS pixels */
  width: number
  height: number
  view: View
  scrollTop: number
  cursors: Cursor[]
  /** id of the active cursor, the one the values are read at; null = none */
  activeCursor: string | null
  /** last displayed time (VCD units) */
  end: number
  timescaleFs: number
  /** keys of the signals driven by `force`, marked as in the list */
  forced?: ReadonlySet<string>
  background: ImageBackground
  /** image pixels per CSS pixel */
  pixelRatio: number
}

/** Colors of the name and value columns. The dark ones repeat app/styles.css (`.wave-*` rules); keep the two in step. */
interface ListColors {
  bg: string
  head: string
  headText: string
  /** line under the header and between the two columns */
  line: string
  /** line under each signal row */
  rowLine: string
  name: string
  bitName: string
  /** the `[7:0]` after the name of a bus */
  width: string
  missing: string
  value: string
  expandBorder: string
  expandText: string
  forcedBg: string
  forcedText: string
  dividerText: string
  dividerLine: string
  groupText: string
  groupLine: string
  groupCount: string
  /** the bar between the list and the waves: 2 px, 1 px and 2 px */
  split: [string, string, string]
}

const DARK_LIST: ListColors = {
  bg: '#0c0c0c',
  head: '#141414',
  headText: '#8b8e96',
  line: '#222222',
  rowLine: '#141414',
  name: '#e8ffe8',
  bitName: '#b9cbb9',
  width: '#6f7b6f',
  missing: '#777777',
  value: '#ffe14d',
  expandBorder: '#555566',
  expandText: '#cfd8ff',
  forcedBg: '#e5a33b',
  forcedText: '#111111',
  dividerText: '#c9d6c9',
  dividerLine: '#2c362c',
  groupText: '#cfd8ff',
  groupLine: '#263042',
  groupCount: '#6f7b8f',
  split: ['#0c0c0c', '#3a3c42', '#000000']
}

const LIGHT_LIST: ListColors = {
  bg: '#ffffff',
  head: '#f4f4f4',
  headText: '#555555',
  line: '#cfcfcf',
  rowLine: '#ececec',
  name: '#111111',
  bitName: '#444444',
  width: '#777777',
  missing: '#999999',
  value: '#7a5a00',
  expandBorder: '#9999aa',
  expandText: '#333344',
  forcedBg: '#e5a33b',
  forcedText: '#111111',
  dividerText: '#2c362c',
  dividerLine: '#cdd5cd',
  groupText: '#1f2c4d',
  groupLine: '#c5cee0',
  groupCount: '#66708a',
  split: ['#ffffff', '#cfcfcf', '#ffffff']
}

// every trace color darkened until it reads on white; `white` has no light counterpart and becomes near black
const LIGHT_SIGNALS: WavePalette['signals'] = {
  green: '#0a7a22',
  yellow: '#8a7400',
  cyan: '#007a80',
  magenta: '#a81fa8',
  orange: '#b85c00',
  blue: '#1f5fd0',
  red: '#c62828',
  white: '#222222'
}

const LIGHT_WAVES: WavePalette = {
  bg: '#ffffff',
  grid: '#e4e4e4',
  wave: LIGHT_SIGNALS.green,
  waveSel: LIGHT_SIGNALS.green,
  divider: '#eef1ee',
  group: '#e9eef8',
  x: '#d40000',
  z: '#a06a00',
  u: '#c44a00',
  text: '#111111',
  ruler: '#f4f4f4',
  rulerText: '#444444',
  tick: '#999999',
  beyond: '#f0f0f0',
  cursorActive: '#a36a00',
  cursor: '#006f9e',
  cursorText: '#ffffff',
  signals: LIGHT_SIGNALS
}

const THEMES: Record<ImageBackground, { list: ListColors; waves: WavePalette }> = {
  dark: { list: DARK_LIST, waves: COLORS },
  light: { list: LIGHT_LIST, waves: LIGHT_WAVES }
}

/** Width in CSS pixels of the bar between the list and the waves (`.wave-split`). */
const SPLIT_W = 5
/** Horizontal padding of a cell of the list. */
const PAD = 8
/** Side of the +/− box of a bus, and the gap after it; a row without the box keeps the space. */
const EXPAND_W = 14
const EXPAND_GAP = 6

/** `text` cut with an ellipsis so that it fits in `max` pixels with the current font of `g`; empty when not even the ellipsis fits. */
function fitText(g: CanvasRenderingContext2D, text: string, max: number): string {
  if (g.measureText(text).width <= max) return text
  let cut = text
  while (cut.length > 1 && g.measureText(cut + '…').width > max) cut = cut.slice(0, -1)
  return g.measureText(cut + '…').width <= max ? cut + '…' : ''
}

/**
 * Paint the wave window described by `spec` on a new canvas and return it: the name and value
 * columns under their header on the left, the ruler and the waves on the right. The image is as
 * wide as the three columns on screen and ends at the last visible row, or at the bottom of the
 * waves area when the rows go beyond it. The selection is not painted.
 */
export function composeWaveImage(spec: WaveImageSpec): HTMLCanvasElement {
  const { rows, layout, nameW, valueW, scrollTop, pixelRatio: pr } = spec
  const { list: L, waves: palette } = THEMES[spec.background]
  // 1 px more: the line between the two columns
  const listW = nameW + valueW + 1
  const wavesX = listW + SPLIT_W
  const bodyH = Math.max(ROW_H, Math.min(spec.height, layout.height - scrollTop))
  const totalH = RULER_H + bodyH
  const active = spec.cursors.find((c) => c.id === spec.activeCursor)

  const canvas = document.createElement('canvas')
  canvas.width = Math.round((wavesX + spec.width) * pr)
  canvas.height = Math.round(totalH * pr)
  const g = canvas.getContext('2d')!

  // waves: the painter of the screen, on canvases of its own at the resolution of the image
  const wave = document.createElement('canvas')
  const ruler = document.createElement('canvas')
  drawWaves({
    wave,
    ruler,
    width: spec.width,
    height: bodyH,
    view: spec.view,
    rows,
    layout,
    scrollTop,
    selected: new Set(),
    cursors: spec.cursors,
    activeCursor: spec.activeCursor,
    end: spec.end,
    timescaleFs: spec.timescaleFs,
    palette,
    pixelRatio: pr
  })
  g.drawImage(ruler, Math.round(wavesX * pr), 0)
  g.drawImage(wave, Math.round(wavesX * pr), Math.round(RULER_H * pr))

  g.setTransform(pr, 0, 0, pr, 0, 0)
  // the interface font is only known to CSS; the page tells which one it is
  const uiFont = getComputedStyle(document.body).fontFamily
  g.textBaseline = 'middle'

  // bar between the list and the waves
  let x = listW
  for (const [i, w] of [2, 1, 2].entries()) {
    g.fillStyle = L.split[i]
    g.fillRect(x, 0, w, totalH)
    x += w
  }

  // header
  g.fillStyle = L.head
  g.fillRect(0, 0, listW, RULER_H)
  g.fillStyle = L.line
  g.fillRect(0, RULER_H - 1, listW, 1)
  g.fillRect(nameW, 0, 1, RULER_H - 1)
  g.fillStyle = L.headText
  g.font = `11px ${uiFont}`
  g.fillText('Signal', PAD, RULER_H / 2)
  g.fillText(fitText(g, active ? `Value @${active.name}` : 'Value', valueW - 2 * PAD), nameW + 1 + PAD, RULER_H / 2)

  // rows
  g.save()
  g.beginPath()
  g.rect(0, RULER_H, listW, bodyH)
  g.clip()
  g.translate(0, RULER_H)
  g.fillStyle = L.bg
  g.fillRect(0, 0, listW, bodyH)
  g.fillStyle = L.line
  g.fillRect(nameW, 0, 1, bodyH)

  for (const r of imageRows(rows, layout, active?.t ?? null, scrollTop, bodyH)) {
    const row = rows[r.index]
    const mid = r.top + r.height / 2
    if (row.kind === 'divider') {
      g.fillStyle = palette.divider
      g.fillRect(0, r.top, listW, r.height)
      g.fillStyle = L.dividerLine
      g.fillRect(0, r.top, listW, 1)
      g.fillRect(0, r.top + r.height - 1, listW, 1)
      g.fillStyle = L.dividerText
      g.font = `600 11px ${uiFont}`
      g.textAlign = 'center'
      g.fillText(fitText(g, r.name, listW - 2 * PAD), listW / 2, mid)
      g.textAlign = 'left'
      continue
    }
    if (row.kind === 'group') {
      g.fillStyle = palette.group
      g.fillRect(0, r.top, listW, r.height)
      g.fillStyle = L.groupLine
      g.fillRect(0, r.top + r.height - 1, listW, 1)
      g.fillStyle = L.groupText
      g.font = `600 12px ${uiFont}`
      g.textAlign = 'center'
      g.fillText(row.collapsed ? '▸' : '▾', PAD + EXPAND_W / 2, mid)
      g.textAlign = 'left'
      const nameX = PAD + EXPAND_W + EXPAND_GAP
      g.font = `11px ${uiFont}`
      const count = `(${row.count})`
      const countW = g.measureText(count).width + 6
      g.font = `600 12px ${uiFont}`
      const name = fitText(g, r.name, listW - PAD - nameX - countW)
      g.fillText(name, nameX, mid)
      const after = nameX + g.measureText(name).width + 6
      g.fillStyle = L.groupCount
      g.font = `11px ${uiFont}`
      g.fillText(count, after, mid)
      continue
    }

    // signal: name cell
    g.fillStyle = L.rowLine
    g.fillRect(0, r.top + r.height - 1, nameW, 1)
    g.fillRect(nameW + 1, r.top + r.height - 1, valueW, 1)
    // the same indents as `.wave-name`, `.bit` and `.in-group` in the list
    let nx = row.group ? (row.bit !== null ? 42 : 24) : row.bit !== null ? 26 : PAD
    const bus = row.bit === null && isBus(row.sig)
    if (bus) {
      g.strokeStyle = L.expandBorder
      g.lineWidth = 1
      g.strokeRect(nx + 0.5, mid - EXPAND_W / 2 + 0.5, EXPAND_W - 1, EXPAND_W - 1)
      g.fillStyle = L.expandText
      g.font = `11px ${MONO_FONT}`
      g.textAlign = 'center'
      g.fillText(row.expanded ? '−' : '+', nx + EXPAND_W / 2, mid + 0.5)
      g.textAlign = 'left'
    }
    nx += EXPAND_W + EXPAND_GAP
    g.font = `11px ${MONO_FONT}`
    const widthText = bus ? `[${row.sig!.width - 1}:0]` : ''
    const widthW = bus ? g.measureText(widthText).width + 4 : 0
    g.font = `10px ${MONO_FONT}`
    const forced = !!spec.forced?.has(row.key)
    const forcedW = forced ? g.measureText('F').width + 8 + 6 : 0
    g.font = `12px ${MONO_FONT}`
    const name = fitText(g, r.name, nameW - PAD - nx - widthW - forcedW)
    const nameEnd = nx + g.measureText(name).width
    g.fillStyle = !row.sig ? L.missing : row.bit !== null ? L.bitName : L.name
    g.fillText(name, nx, mid + 0.5)
    // a signal that is not in the waveform is struck through, as in the list
    if (!row.sig) g.fillRect(nx, Math.round(mid), nameEnd - nx, 1)
    if (bus) {
      g.fillStyle = L.width
      g.font = `11px ${MONO_FONT}`
      g.fillText(widthText, nameEnd + 4, mid + 0.5)
    }
    if (forced) {
      const bx = nameEnd + widthW + 6
      g.fillStyle = L.forcedBg
      g.beginPath()
      g.roundRect(bx, mid - 7, forcedW - 6, 14, 3)
      g.fill()
      g.fillStyle = L.forcedText
      g.font = `10px ${MONO_FONT}`
      g.fillText('F', bx + 4, mid + 0.5)
    }

    // value cell: right-aligned, cut on the left when it does not fit, as in the list
    g.save()
    g.beginPath()
    g.rect(nameW + 1 + PAD, r.top, valueW - 2 * PAD, r.height)
    g.clip()
    g.fillStyle = L.value
    g.font = `12px ${MONO_FONT}`
    g.textAlign = 'right'
    g.fillText(r.value, listW - PAD, mid + 0.5)
    g.restore()
  }
  g.restore()
  return canvas
}

/** Compose the image of `spec` and give its PNG file content in base64 (no `data:` prefix). */
export function waveImagePng(spec: WaveImageSpec): string {
  return composeWaveImage(spec).toDataURL('image/png').replace(/^data:image\/png;base64,/, '')
}
