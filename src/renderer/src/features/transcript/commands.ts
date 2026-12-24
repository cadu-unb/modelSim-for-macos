/**
 * Parsing of Transcript commands (ModelSim syntax) into a typed Command. Parsing is pure;
 * App executes the result. To add a command: add a variant here, parse it, handle it in App.
 */
import type { Std } from '@shared/project'
import type { Radix } from '@shared/waveform/radix'
import { parseTime } from '@shared/waveform/time'
import { isWaveColor, WAVE_COLOR_NAMES, type WaveColor } from '../waveform/theme'
import { RADIX_NAMES } from '../waveform/waveFormat'

export type Command =
  | { kind: 'help' }
  | { kind: 'clear' }
  | { kind: 'compile' }
  | { kind: 'vsim'; entity: string }
  | { kind: 'run'; mode: 'step'; lengthFs?: number }
  | { kind: 'run'; mode: 'all' }
  | { kind: 'restart' }
  | { kind: 'break' }
  /** `radix` and `color`, when given (`-radix`, `-color`), are set on every signal the pattern matches */
  | { kind: 'add-wave'; pattern: string; radix?: Radix; color?: WaveColor }
  | { kind: 'add-divider'; label: string }
  /** `patterns`: one or more signal patterns, as in `add-wave` */
  | { kind: 'add-group'; name: string; patterns: string[] }
  | { kind: 'delete-wave' }
  | { kind: 'radix'; radix: Radix }
  | { kind: 'list-forces' }
  | { kind: 'force'; args: string }
  | { kind: 'noforce'; names: string[] }
  | { kind: 'std'; std: Std }
  /** `path`: the format file to write, as typed (may be relative to the project folder) */
  | { kind: 'write-format'; path: string }
  /** `path`: the format file (`.do`) to load, as typed (may be relative to the project folder) */
  | { kind: 'do'; path: string }

export type ParseResult = Command | { error: string }

/** Last path component, lower case: /tb/uut/clk → clk */
const leaf = (s: string) => s.split('/').filter(Boolean).pop()!.toLowerCase()

/** Label of `add wave -divider <label>`: the rest of the line, without the quotes or braces around it. */
function dividerLabel(raw: string): string {
  const rest = raw.replace(/^\s*add\s+wave\s+-divider\s*/i, '').trim()
  const wrapped = /^"(.*)"$/.exec(rest) ?? /^\{(.*)\}$/.exec(rest)
  return wrapped ? wrapped[1] : rest
}

const RADIX_CHOICES = '<bin|oct|hex|unsigned|signed|ascii>'

/**
 * `add wave [-radix <base>] [-color <name>] [<pattern>]`: the options come before the pattern, in
 * any order; `args` is what follows `add wave`. No pattern means `*`.
 */
function addWaveCommand(args: string[]): ParseResult {
  let radix: Radix | undefined
  let color: WaveColor | undefined
  let i = 0
  for (; i < args.length; i += 2) {
    const option = args[i].toLowerCase()
    const value = (args[i + 1] ?? '').toLowerCase()
    if (option === '-radix') {
      radix = RADIX_NAMES[value]
      if (!radix) return { error: `Usage: add wave -radix ${RADIX_CHOICES} <pattern>` }
    } else if (option === '-color') {
      if (!isWaveColor(value)) return { error: `Usage: add wave -color <${WAVE_COLOR_NAMES.join('|')}> <pattern>` }
      color = value
    } else break
  }
  return { kind: 'add-wave', pattern: args.slice(i).join(' ') || '*', ...(radix && { radix }), ...(color && { color }) }
}

const GROUP_USAGE = 'Usage: add wave -group <name> <pattern> [<pattern> ...]'

/**
 * `add wave -group <name> <pattern> [<pattern> ...]`: the name is one word, or several inside
 * quotes or braces; what follows it are the patterns.
 */
function groupCommand(raw: string): ParseResult {
  const rest = raw.replace(/^\s*add\s+wave\s+-group\s*/i, '').trim()
  const m = /^"([^"]*)"\s*(.*)$/.exec(rest) ?? /^\{([^}]*)\}\s*(.*)$/.exec(rest) ?? /^(\S+)\s*(.*)$/.exec(rest)
  const name = m?.[1].trim()
  const patterns = m?.[2].split(/\s+/).filter(Boolean) ?? []
  return name && patterns.length ? { kind: 'add-group', name, patterns } : { error: GROUP_USAGE }
}

/** File name of `write format wave <file>` and `do <file>`: what follows `prefix`, without the quotes or braces around it. */
function fileArgument(raw: string, prefix: RegExp): string {
  const rest = raw.replace(prefix, '').trim()
  const wrapped = /^"(.*)"$/.exec(rest) ?? /^\{(.*)\}$/.exec(rest)
  return wrapped ? wrapped[1] : rest
}

const WRITE_USAGE = 'Usage: write format wave <file.do>'
const DO_USAGE = 'Usage: do <file.do> (only wave format files are supported)'

export function parseCommand(raw: string): ParseResult {
  const [cmd, ...args] = raw.trim().split(/\s+/)
  const c = cmd.toLowerCase()
  switch (c) {
    case 'help':
      return { kind: 'help' }
    case 'clear':
      return { kind: 'clear' }
    case 'vcom':
      return { kind: 'compile' }
    case 'vsim': {
      const entity = args.filter((a) => !a.startsWith('-'))[0]?.replace(/^work\./i, '').toLowerCase()
      return entity ? { kind: 'vsim', entity } : { error: 'Usage: vsim <entity>' }
    }
    case 'run': {
      if (args[0] === '-all' || args[0] === '-a' || args[0] === 'all') return { kind: 'run', mode: 'all' }
      if (!args.length) return { kind: 'run', mode: 'step' }
      const t = parseTime(args.join(' '))
      return t === null ? { error: `Invalid time "${args.join(' ')}".` } : { kind: 'run', mode: 'step', lengthFs: t }
    }
    case 'restart':
      return { kind: 'restart' }
    case 'break':
      return { kind: 'break' }
    case 'add':
    case 'delete':
      if (args[0]?.toLowerCase() !== 'wave') return { error: `Usage: ${c} wave <pattern>` }
      if (c === 'add' && args[1]?.toLowerCase() === '-divider') return { kind: 'add-divider', label: dividerLabel(raw) }
      if (c === 'add' && args[1]?.toLowerCase() === '-group') return groupCommand(raw)
      return c === 'delete' ? { kind: 'delete-wave' } : addWaveCommand(args.slice(1))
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
      return /\.do$/i.test(path) ? { kind: 'do', path } : { error: DO_USAGE }
    }
    case 'std':
      return args[0] === '08' || args[0] === '93c' ? { kind: 'std', std: args[0] } : { error: 'Usage: std <08|93c>' }
    default:
      return { error: `Unknown command "${cmd}". Type "help".` }
  }
}
