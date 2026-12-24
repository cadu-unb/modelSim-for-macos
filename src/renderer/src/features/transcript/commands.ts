/**
 * Parsing of Transcript commands (ModelSim syntax) into a typed Command. Parsing is pure;
 * App executes the result. To add a command: add a variant here, parse it, handle it in App.
 */
import type { Std } from '@shared/project'
import type { Radix } from '@shared/waveform/radix'
import { DEFAULT_TIME_UNIT, isTimeUnit, parseTime, TIME_UNITS, type TimeUnit } from '@shared/waveform/time'
import { isThemeChoice, THEME_CHOICES, type ThemeChoice } from '../../ui/theme'
import { EXPORT_MODES, isExportModeId, type ExportModeId } from '../export/modes'
import { isWaveColor, WAVE_COLOR_NAMES } from '../waveform/theme'
import { RADIX_NAMES, splitWords } from '../waveform/waveFormat'
import { ROW_H, type SignalStyle } from '../waveform/waveItems'

export type Command =
  | { kind: 'help' }
  | { kind: 'clear' }
  | { kind: 'compile'; mode: 'out-of-date' | 'all' }
  /** `file`: the file to compile, as typed (relative to the project folder) */
  | { kind: 'compile'; mode: 'selected'; file: string }
  /** `arch`: the architecture to simulate; `timeUnit`: the unit of times typed without one (`-t`). Absent = left as it is */
  | { kind: 'vsim'; entity: string; arch?: string; timeUnit?: TimeUnit }
  | { kind: 'run'; mode: 'step'; lengthFs?: number }
  | { kind: 'run'; mode: 'all' }
  | { kind: 'restart' }
  | { kind: 'break' }
  /** the style, when given (`-radix`, `-color`, `-height`), is set on every signal the pattern matches */
  | ({ kind: 'add-wave'; pattern: string } & SignalStyle)
  /** `group`: name of the group the divider goes into (created if new); absent = the top level of the list */
  | { kind: 'add-divider'; label: string; group?: string }
  /** `patterns`: one or more signal patterns, as in `add-wave`; the style as in `add-wave` */
  | ({ kind: 'add-group'; name: string; patterns: string[] } & SignalStyle)
  | { kind: 'delete-wave' }
  | { kind: 'radix'; radix: Radix }
  | { kind: 'list-forces' }
  | { kind: 'force'; args: string }
  | { kind: 'noforce'; names: string[] }
  | { kind: 'std'; std: Std }
  /** `path`: the format file to write, as typed (may be relative to the project folder) */
  | { kind: 'write-format'; path: string }
  /** `path`: the script to run, as typed (may be relative to the project folder) */
  | { kind: 'do'; path: string }
  /**
   * `signals`: names or patterns, as in `add-wave`. `timeFs`: the time to read the values at, in
   * femtoseconds (absent = the active cursor, or the end of the simulation). `radix`: absent = the
   * default one of each signal.
   */
  | { kind: 'examine'; signals: string[]; radix?: Radix; timeFs?: number }
  | { kind: 'quit-sim' }
  | { kind: 'wave-zoom'; mode: 'full' | 'in' | 'out' }
  /** the interval to show, in femtoseconds; `toFs` is after `fromFs` */
  | { kind: 'wave-zoom'; mode: 'range'; fromFs: number; toFs: number }
  | { kind: 'echo'; text: string }
  /** the color theme of the interface; `system` follows the operating system */
  | { kind: 'theme'; theme: ThemeChoice }
  /**
   * Export an entity to a vibesim file. `mode`: absent = the last mode used. `entity`: lower case;
   * absent = the default one for the current top. `file`: where to write, as typed (may be relative
   * to the project folder); absent = ask with the save dialog.
   */
  | { kind: 'export-vsim'; mode?: ExportModeId; entity?: string; file?: string }

export type ParseResult = Command | { error: string }

/** Last path component, lower case: /tb/uut/clk → clk */
const leaf = (s: string) => s.split('/').filter(Boolean).pop()!.toLowerCase()

const RADIX_CHOICES = '<bin|oct|hex|unsigned|signed|ascii>'
const GROUP_USAGE = 'Usage: add wave -group <name> <pattern> [<pattern> ...]'

/**
 * `add wave [options] [<pattern> ...]`, as typed or as ModelSim writes it in a format file. `raw`
 * is the whole command. Words follow the Tcl rules (braces and quotes hold blanks). Options:
 * `-radix`, `-color` and `-height` style the signals; `-group <name>` puts them in a group;
 * `-divider <label>` adds a divider instead, its label going to the end of the line; `-noupdate`
 * and `-format <kind>` have nothing to do here. A dataset prefix (`sim:/tb/clk`) is dropped.
 * No pattern means `*`, except in a group.
 */
function addWaveCommand(raw: string): ParseResult {
  let words: string[]
  try {
    words = splitWords(raw.replace(/^\s*add\s+wave\s*/i, ''))
  } catch (e) {
    return { error: `add wave: ${(e as Error).message}` }
  }
  const style: SignalStyle = {}
  let group: string | undefined
  let divider: string | undefined
  const patterns: string[] = []
  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    const option = word.toLowerCase()
    if (divider !== undefined) divider = divider ? `${divider} ${word}` : word
    else if (!word.startsWith('-')) patterns.push(word.replace(/^\w+:(?=\/)/, ''))
    else if (option === '-noupdate') continue
    else if (option === '-divider') divider = ''
    else {
      const value = words[++i]
      if (option === '-format') continue
      if (option === '-group') {
        if (!value) return { error: GROUP_USAGE }
        group = value
      } else if (option === '-radix') {
        style.radix = RADIX_NAMES[(value ?? '').toLowerCase()]
        if (!style.radix) return { error: `Usage: add wave -radix ${RADIX_CHOICES} <pattern>` }
      } else if (option === '-color') {
        const color = (value ?? '').toLowerCase()
        if (!isWaveColor(color)) return { error: `Usage: add wave -color <${WAVE_COLOR_NAMES.join('|')}> <pattern>` }
        style.color = color
      } else if (option === '-height') {
        const px = Number(value)
        if (!value || !Number.isFinite(px)) return { error: 'Usage: add wave -height <pixels> <pattern>' }
        style.height = px > ROW_H ? 'tall' : 'normal'
      } else return { error: `add wave: unknown option ${word}.` }
    }
  }
  if (divider !== undefined) return { kind: 'add-divider', label: divider, ...(group !== undefined && { group }) }
  if (group !== undefined) return patterns.length ? { kind: 'add-group', name: group, patterns, ...style } : { error: GROUP_USAGE }
  return { kind: 'add-wave', pattern: patterns.join(' ') || '*', ...style }
}

/** A word that is a time unit, as `parseTime` accepts after the number. */
const TIME_UNIT = /^(fs|ps|ns|us|ms|sec|s)$/i

/**
 * Read a time at `words[i]`: the number and its unit in one word (`100ns`) or in two (`100 ns`);
 * no unit means ns. Gives the time in femtoseconds (null when it is not a time) and the index of
 * the word after it.
 */
function timeAt(words: string[], i: number): { fs: number | null; next: number } {
  const two = TIME_UNIT.test(words[i + 1] ?? '')
  return { fs: parseTime(two ? `${words[i]} ${words[i + 1]}` : (words[i] ?? '')), next: i + (two ? 2 : 1) }
}

const EXAMINE_USAGE = `Usage: examine [-radix ${RADIX_CHOICES}] [-time <time>] <signal> [<signal> ...]`

/** `examine [-radix <base>] [-time <time>] <signal> [<signal> ...]`: the options come before the signals, in any order. */
function examineCommand(args: string[]): ParseResult {
  let radix: Radix | undefined
  let timeFs: number | undefined
  let i = 0
  while (i < args.length && args[i].startsWith('-')) {
    const option = args[i].toLowerCase()
    if (option === '-radix') {
      radix = RADIX_NAMES[(args[i + 1] ?? '').toLowerCase()]
      if (!radix) return { error: EXAMINE_USAGE }
      i += 2
    } else if (option === '-time') {
      const t = timeAt(args, i + 1)
      if (t.fs === null) return { error: EXAMINE_USAGE }
      timeFs = t.fs
      i = t.next
    } else return { error: EXAMINE_USAGE }
  }
  const signals = args.slice(i)
  if (!signals.length) return { error: EXAMINE_USAGE }
  return { kind: 'examine', signals, ...(radix && { radix }), ...(timeFs !== undefined && { timeFs }) }
}

const ZOOM_USAGE = 'Usage: wave zoom full | in | out | range <t1> <t2>'

/** `wave zoom full | in | out | range <t1> <t2>`; `args` is what follows `wave`. */
function waveZoomCommand(args: string[]): ParseResult {
  if (args[0]?.toLowerCase() !== 'zoom') return { error: ZOOM_USAGE }
  const mode = (args[1] ?? '').toLowerCase()
  if ((mode === 'full' || mode === 'in' || mode === 'out') && args.length === 2) return { kind: 'wave-zoom', mode }
  if (mode !== 'range') return { error: ZOOM_USAGE }
  const from = timeAt(args, 2)
  const to = timeAt(args, from.next)
  if (from.fs === null || to.fs === null || to.next !== args.length) return { error: ZOOM_USAGE }
  if (to.fs <= from.fs) return { error: 'wave zoom range: <t2> must be after <t1>.' }
  return { kind: 'wave-zoom', mode: 'range', fromFs: from.fs, toFs: to.fs }
}

/** File name of `vcom <file>`, `write format wave <file>` and `do <file>`, or text of `echo`: what follows `prefix`, without the quotes or braces around it. */
function fileArgument(raw: string, prefix: RegExp): string {
  const rest = raw.replace(prefix, '').trim()
  const wrapped = /^"(.*)"$/.exec(rest) ?? /^\{(.*)\}$/.exec(rest)
  return wrapped ? wrapped[1] : rest
}

const VSIM_USAGE = 'Usage: vsim [-t <unit>] [work.]<entity>[(<architecture>)]'

/**
 * `vsim [-t <unit>] [work.]<entity>[(<architecture>)]`. `-t` takes one of TIME_UNITS; any other
 * option is ignored. Names come back in lower case.
 */
function vsimCommand(args: string[]): ParseResult {
  let timeUnit: TimeUnit | undefined
  let target: string | undefined
  for (let i = 0; i < args.length; i++) {
    if (args[i].toLowerCase() === '-t') {
      const unit = (args[++i] ?? '').toLowerCase()
      if (!isTimeUnit(unit)) return { error: `vsim: invalid time unit "${args[i] ?? ''}" (use ${TIME_UNITS.join(', ')}).` }
      timeUnit = unit
    } else if (!args[i].startsWith('-')) target ??= args[i]
  }
  const m = /^(?:work\.)?([^()]+)(?:\(([^()]+)\))?$/i.exec(target ?? '')
  if (!m) return { error: VSIM_USAGE }
  return { kind: 'vsim', entity: m[1].toLowerCase(), ...(m[2] && { arch: m[2].toLowerCase() }), ...(timeUnit && { timeUnit }) }
}

const EXPORT_MODE_OPTIONS = EXPORT_MODES.map((m) => `-${m.id}`)
const EXPORT_USAGE = `Usage: export vsim [${EXPORT_MODE_OPTIONS.join('|')}] [<entity>] [<file.vsim>]`

/**
 * `export vsim [-<mode>] [<entity>] [<file>]`; `args` is what follows `export`. The mode option is
 * the id of any registered export mode and may come anywhere after `vsim`.
 */
function exportCommand(args: string[]): ParseResult {
  if (args[0]?.toLowerCase() !== 'vsim') return { error: EXPORT_USAGE }
  let mode: ExportModeId | undefined
  const names: string[] = []
  for (const word of args.slice(1)) {
    if (!word.startsWith('-')) names.push(word)
    else {
      const id = word.slice(1).toLowerCase()
      if (!isExportModeId(id)) return { error: `export vsim: unknown mode ${word} (use ${EXPORT_MODE_OPTIONS.join(', ')}).` }
      mode = id
    }
  }
  if (names.length > 2) return { error: EXPORT_USAGE }
  const [entity, file] = names
  return { kind: 'export-vsim', ...(mode && { mode }), ...(entity && { entity: entity.toLowerCase() }), ...(file && { file }) }
}

const VCOM_USAGE = 'Usage: vcom | vcom -all | vcom <file.vhd>'
const WRITE_USAGE = 'Usage: write format wave <file.do>'
const DO_USAGE = 'Usage: do <file.do>'
const THEME_USAGE = `Usage: theme <${THEME_CHOICES.join('|')}>`

/**
 * Parse one Transcript command line. `defaultUnit` is the unit of the time of `run` when it is
 * typed without one (`run 2`).
 */
export function parseCommand(raw: string, defaultUnit: TimeUnit = DEFAULT_TIME_UNIT): ParseResult {
  const [cmd, ...args] = raw.trim().split(/\s+/)
  const c = cmd.toLowerCase()
  switch (c) {
    case 'help':
      return { kind: 'help' }
    case 'clear':
      return { kind: 'clear' }
    case 'vcom': {
      if (!args.length) return { kind: 'compile', mode: 'out-of-date' }
      if (args[0].toLowerCase() === '-all') return { kind: 'compile', mode: 'all' }
      const file = fileArgument(raw, /^\s*vcom\s*/i)
      return file.startsWith('-') ? { error: VCOM_USAGE } : { kind: 'compile', mode: 'selected', file }
    }
    case 'vsim':
      return vsimCommand(args)
    case 'run': {
      if (args[0] === '-all' || args[0] === '-a' || args[0] === 'all') return { kind: 'run', mode: 'all' }
      if (!args.length) return { kind: 'run', mode: 'step' }
      const t = parseTime(args.join(' '), defaultUnit)
      return t === null ? { error: `Invalid time "${args.join(' ')}".` } : { kind: 'run', mode: 'step', lengthFs: t }
    }
    case 'restart':
      return { kind: 'restart' }
    case 'break':
      return { kind: 'break' }
    case 'add':
    case 'delete':
      if (args[0]?.toLowerCase() !== 'wave') return { error: `Usage: ${c} wave <pattern>` }
      return c === 'delete' ? { kind: 'delete-wave' } : addWaveCommand(raw)
    case 'radix': {
      const radix = RADIX_NAMES[(args[args.length - 1] ?? '').toLowerCase()]
      return radix ? { kind: 'radix', radix } : { error: `Usage: radix ${RADIX_CHOICES}` }
    }
    case 'force':
      return args.length ? { kind: 'force', args: args.join(' ') } : { kind: 'list-forces' }
    case 'noforce':
      return args.length ? { kind: 'noforce', names: args.map(leaf) } : { error: 'Usage: noforce <signal> | noforce *' }
    case 'write': {
      if (args[0]?.toLowerCase() !== 'format' || args[1]?.toLowerCase() !== 'wave') return { error: WRITE_USAGE }
      const path = fileArgument(raw, /^\s*write\s+format\s+wave\s*/i)
      return path ? { kind: 'write-format', path } : { error: WRITE_USAGE }
    }
    case 'do': {
      const path = fileArgument(raw, /^\s*do\s*/i)
      return path ? { kind: 'do', path } : { error: DO_USAGE }
    }
    case 'examine':
      return examineCommand(args)
    case 'quit':
      return args.length === 1 && args[0].toLowerCase() === '-sim' ? { kind: 'quit-sim' } : { error: 'Usage: quit -sim' }
    case 'wave':
      return waveZoomCommand(args)
    case 'echo':
      return { kind: 'echo', text: fileArgument(raw, /^\s*echo\s?/i) }
    case 'theme': {
      const theme = (args[0] ?? '').toLowerCase()
      return args.length === 1 && isThemeChoice(theme) ? { kind: 'theme', theme } : { error: THEME_USAGE }
    }
    case 'export':
      return exportCommand(args)
    case 'std':
      return args[0] === '08' || args[0] === '93c' ? { kind: 'std', std: args[0] } : { error: 'Usage: std <08|93c>' }
    default:
      return { error: `Unknown command "${cmd}". Type "help".` }
  }
}
