/**
 * The wave list as a ModelSim format file (`wave.do`): `toWaveDo` writes the `add wave` lines that
 * rebuild the list and `fromWaveDo` reads them back. Only that subset of the ModelSim syntax is
 * understood: cursors, zoom and whether a bus or a group is open are not in the file. Pure
 * functions; reading and writing the file itself is done by the caller.
 */
import type { Radix } from '@shared/waveform/radix'
import { DEFAULT_WAVE_COLOR, isWaveColor } from './theme'
import { newDivider, newGroup, ROW_H, ROW_HEIGHTS, type GroupItem, type LeafItem, type SignalItem, type WaveItem } from './waveItems'

/** Radix of each name accepted after `-radix`, in a format file and in the Transcript alike. */
export const RADIX_NAMES: Record<string, Radix> = {
  bin: 'bin',
  binary: 'bin',
  oct: 'oct',
  octal: 'oct',
  ascii: 'ascii',
  hex: 'hex',
  hexadecimal: 'hex',
  unsigned: 'unsigned',
  dec: 'unsigned',
  decimal: 'signed',
  signed: 'signed'
}

/** Name each radix is written with in a format file (the ones ModelSim itself writes). */
const RADIX_DO_NAME: Record<Radix, string> = {
  bin: 'binary',
  oct: 'octal',
  hex: 'hexadecimal',
  unsigned: 'unsigned',
  signed: 'decimal',
  ascii: 'ascii'
}

/** Radix of a signal whose line has no `-radix` (ModelSim shows it bit by bit). */
const RADIX_WHEN_ABSENT: Radix = 'bin'

/** What `fromWaveDo` gives: the list read and one warning for each thing it skipped. */
export interface WaveDoResult {
  items: WaveItem[]
  /** each one starts with `line <n>:`, the number of the line in the text */
  avisos: string[]
}

/** Tell whether the braces of `text` are closed in the order they were opened. */
function bracesBalanced(text: string): boolean {
  let depth = 0
  for (const ch of text) {
    if (ch === '{') depth++
    else if (ch === '}' && --depth < 0) return false
  }
  return depth === 0
}

/** A label or a name as one Tcl word: in braces, or in quotes when braces cannot hold it. */
function quoteWord(text: string): string {
  if (bracesBalanced(text) && !text.includes('\\')) return `{${text}}`
  return `"${text.replace(/[\\"[\]$]/g, '\\$&')}"`
}

/** A signal path as one Tcl word: bare when it only has plain characters. */
const pathWord = (path: string) => (/^[\w/.:()-]+$/.test(path) ? path : quoteWord(path))

/** The `add wave` line of a signal or of a divider; `group` is the name of the group it is in. */
function leafLine(w: LeafItem, group?: string): string {
  const words = ['add wave -noupdate']
  if (group !== undefined) words.push('-group', quoteWord(group))
  if (w.kind === 'divider') words.push('-divider', quoteWord(w.label))
  else {
    words.push('-radix', RADIX_DO_NAME[w.radix])
    if (w.color) words.push('-color', w.color)
    if (w.height) words.push('-height', String(ROW_HEIGHTS[w.height]))
    words.push(pathWord(w.key))
  }
  return words.join(' ')
}

/**
 * Write the wave list as the text of a ModelSim format file: one `add wave` line per signal and
 * per divider, in the order of the list, between `onerror {resume}` and `update`. A group is the
 * `-group {<name>}` of the lines of its items, so a group with no items is not written.
 */
export function toWaveDo(items: WaveItem[]): string {
  const lines = ['onerror {resume}']
  for (const w of items) {
    if (w.kind === 'group') for (const c of w.items) lines.push(leafLine(c, w.name))
    else lines.push(leafLine(w))
  }
  lines.push('update')
  return lines.join('\n') + '\n'
}

/**
 * Split a line into Tcl words: a word in braces is taken as written (braces inside it must be
 * balanced), one in quotes has its backslash escapes undone, any other ends at the next blank.
 * Throws when a brace or a quote is left open.
 */
export function splitWords(line: string): string[] {
  const words: string[] = []
  let i = 0
  while (i < line.length) {
    if (/\s/.test(line[i])) {
      i++
      continue
    }
    if (line[i] === '{') {
      let depth = 1
      let j = i + 1
      for (; j < line.length && depth; j++) {
        if (line[j] === '{') depth++
        else if (line[j] === '}') depth--
      }
      if (depth) throw new Error('unclosed {')
      words.push(line.slice(i + 1, j - 1))
      i = j
    } else if (line[i] === '"') {
      let word = ''
      let j = i + 1
      for (; j < line.length && line[j] !== '"'; j++) {
        if (line[j] === '\\' && j + 1 < line.length) j++
        word += line[j]
      }
      if (j >= line.length) throw new Error('unclosed "')
      words.push(word)
      i = j + 1
    } else {
      let j = i
      while (j < line.length && !/\s/.test(line[j])) j++
      words.push(line.slice(i, j))
      i = j
    }
  }
  return words
}

/** Commands of a ModelSim format file that have nothing to rebuild here. */
const IGNORED_COMMANDS = new Set(['onerror', 'quietly', 'update', 'treeupdate', 'waverestorecursors', 'waverestorezoom'])

/** Path of a signal as the app names it: without the dataset prefix (`sim:`) and starting with `/`. */
function signalPath(word: string): string {
  const path = word.replace(/^\w+:(?=\/)/, '')
  return path.startsWith('/') ? path : '/' + path
}

/**
 * Read the text of a ModelSim format file. Each `add wave` line gives its signals (with the
 * `-radix`, `-color` and `-height` of the line), or a divider (`-divider`); `-group` puts them in
 * the group of that name, created where it first appears. Dividers and groups get fresh ids.
 * Nothing stops the reading: a line that is not understood, an option that is not known and a
 * signal that is already in the list are skipped, each with a warning.
 *
 * A height above the one of a normal row reads as `tall`; a signal without `-radix` is binary.
 */
export function fromWaveDo(text: string): WaveDoResult {
  const items: WaveItem[] = []
  const avisos: string[] = []
  const groups = new Map<string, GroupItem>()
  const seen = new Set<string>()
  const lines = text.split(/\r?\n/)

  for (let n = 0; n < lines.length; n++) {
    const lineNo = n + 1
    const warn = (message: string) => avisos.push(`line ${lineNo}: ${message}`)
    let line = lines[n]
    // a backslash at the end continues the command on the next line
    while (line.endsWith('\\') && n + 1 < lines.length) line = line.slice(0, -1) + ' ' + lines[++n]
    line = line.trim()
    if (!line || line.startsWith('#')) continue

    let words: string[]
    try {
      words = splitWords(line)
    } catch (e) {
      warn(`${(e as Error).message}, line skipped`)
      continue
    }
    const command = words[0].toLowerCase()
    const second = words[1]?.toLowerCase()
    if (IGNORED_COMMANDS.has(command) || (command === 'configure' && second === 'wave')) continue
    if (command !== 'add' || second !== 'wave') {
      warn(`unknown command "${line}", line skipped`)
      continue
    }

    const style: Pick<SignalItem, 'radix' | 'color' | 'height'> = { radix: RADIX_WHEN_ABSENT }
    let group: string | undefined
    let divider: string | undefined
    const paths: string[] = []
    for (let i = 2; i < words.length; i++) {
      const word = words[i]
      if (divider !== undefined) {
        // like the Transcript command, a label without braces or quotes goes to the end of the line
        divider = divider ? `${divider} ${word}` : word
        continue
      }
      if (!word.startsWith('-')) {
        paths.push(word)
        continue
      }
      const option = word.toLowerCase()
      if (option === '-noupdate') continue
      if (option === '-divider') {
        divider = ''
        continue
      }
      const value = words[i + 1]
      const isLast = i + 1 >= words.length - 1
      if (option === '-group' || option === '-radix' || option === '-color' || option === '-height') {
        if (value === undefined) {
          warn(`option ${option} without a value`)
          continue
        }
        i++
        if (option === '-group') group = value
        else if (option === '-radix') {
          const radix = RADIX_NAMES[value.toLowerCase()]
          if (radix) style.radix = radix
          else warn(`radix "${value}" not supported, ignored`)
        } else if (option === '-color') {
          const color = value.toLowerCase()
          if (!isWaveColor(color)) warn(`color "${value}" not supported, ignored`)
          else if (color !== DEFAULT_WAVE_COLOR) style.color = color
        } else {
          const px = Number(value)
          if (!Number.isFinite(px)) warn(`height "${value}" is not a number, ignored`)
          else if (px > ROW_H) style.height = 'tall'
        }
        continue
      }
      // an option that is not known may have a value: what follows it is taken as one unless it is
      // another option or the last word of the line, which is the signal
      const hasValue = value !== undefined && !value.startsWith('-') && !isLast
      warn(`option ${word} ignored`)
      if (hasValue) i++
    }

    const added: LeafItem[] = []
    if (divider !== undefined) added.push(newDivider(divider))
    for (const word of paths) {
      const key = signalPath(word)
      if (key.includes('*')) warn(`pattern "${word}" not supported in a format file, skipped`)
      // VHDL ignores case, so two spellings of a path are the same signal
      else if (seen.has(key.toLowerCase())) warn(`signal ${key} is already in the list, skipped`)
      else {
        seen.add(key.toLowerCase())
        added.push({ kind: 'signal', key, ...style })
      }
    }
    if (!added.length) {
      if (divider === undefined && !paths.length) warn('no signal in this line')
      continue
    }
    if (group === undefined) items.push(...added)
    else {
      let g = groups.get(group)
      if (!g) {
        g = newGroup(group)
        groups.set(group, g)
        items.push(g)
      }
      g.items.push(...added)
    }
  }
  return { items, avisos }
}

/**
 * Give each signal of `items` the spelling its path has in `keys` when the two differ only in
 * upper and lower case (ModelSim keeps the case of the source, the simulator here does not).
 */
export function matchKeyCase(items: WaveItem[], keys: Iterable<string>): WaveItem[] {
  const byLower = new Map<string, string>()
  for (const k of keys) byLower.set(k.toLowerCase(), k)
  const fix = <T extends WaveItem>(w: T): T => (w.kind === 'signal' ? { ...w, key: byLower.get(w.key.toLowerCase()) ?? w.key } : w)
  return items.map((w) => (w.kind === 'group' ? { ...w, items: w.items.map(fix) } : fix(w)))
}
