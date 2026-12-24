/**
 * Per-project, per-top session saved in <project>/.vhdlsim/session-<top>.json:
 * the wave list (signals with radix, expansion, color and height, dividers, and groups of them), the active forces
 * the cursors of the wave window, and what Start Simulation chose for this top (architecture and
 * default time unit).
 */
import type { ForceCmd } from '@shared/simulation/force'
import { isTimeUnit, type TimeUnit } from '@shared/waveform/time'
import type { Cursor } from '../waveform/cursors'
import type { WaveItem } from '../waveform/waveItems'

/**
 * Bump when the meaning of saved data changes. Wave lists of version 2 (signals only, items
 * without `kind`) are converted; older ones are ignored.
 */
export const SESSION_VERSION = 3

export interface Session {
  waves: WaveItem[]
  forces: ForceCmd[]
  /** cursors of the wave window, in creation order; files written before they existed have no such field */
  cursors: Cursor[]
  /** architecture of the top chosen for the simulation; absent = the one GHDL takes by default */
  arch?: string
  /** unit of a time typed without one (`run 2`, run length, `force` times); absent = ns */
  timeUnit?: TimeUnit
}

/** What Start Simulation chooses besides the top entity; both are saved in the session of that top. */
export type SimOptions = Pick<Session, 'arch' | 'timeUnit'>

export const sessionPath = (dir: string, top: string) => `${dir}/.vhdlsim/session-${top}.json`

export function serializeSession(s: Session): string {
  return JSON.stringify({ v: SESSION_VERSION, ...s }, null, 1)
}

/** Wave list of a parsed session file, converted to the current version; null when absent or too old. */
function readWaves(s: { v?: number; waves?: unknown }): WaveItem[] | null {
  if (!Array.isArray(s.waves)) return null
  if (s.v === SESSION_VERSION) return s.waves
  if (s.v === 2) return s.waves.map((w) => ({ ...w, kind: 'signal' }))
  // v1 stored the old hex default for every bus: let the new defaults apply
  return null
}

const isCursor = (c: unknown): c is Cursor => {
  const o = c as Partial<Cursor> | null
  return !!o && typeof o.id === 'string' && typeof o.name === 'string' && typeof o.t === 'number' && Number.isFinite(o.t) && typeof o.locked === 'boolean'
}

/** Cursors of a parsed session file, keeping only the well-formed ones with distinct ids; null when the field is absent. */
function readCursors(cursors: unknown): Cursor[] | null {
  if (!Array.isArray(cursors)) return null
  const ids = new Set<string>()
  return cursors.filter(isCursor).flatMap((c) => {
    if (ids.has(c.id)) return []
    ids.add(c.id)
    return [{ id: c.id, name: c.name, t: c.t, locked: c.locked }]
  })
}

/**
 * Parse a saved session; unknown or outdated parts come back as null. `arch` and `timeUnit` are
 * only present in the result when the file has a valid value for them.
 */
export function parseSession(text: string): { waves: WaveItem[] | null; forces: ForceCmd[] | null; cursors: Cursor[] | null } & SimOptions {
  try {
    const s = JSON.parse(text) as Partial<Session> & { v?: number }
    return {
      waves: readWaves(s),
      forces: Array.isArray(s.forces) ? s.forces : null,
      cursors: readCursors(s.cursors),
      ...(typeof s.arch === 'string' && s.arch && { arch: s.arch }),
      ...(isTimeUnit(s.timeUnit) && { timeUnit: s.timeUnit })
    }
  } catch {
    return { waves: null, forces: null, cursors: null }
  }
}
