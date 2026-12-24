/** Simulation time: all times in the app are integers in femtoseconds. */

const UNITS: [string, number][] = [
  ['s', 1e15],
  ['ms', 1e12],
  ['us', 1e9],
  ['ns', 1e6],
  ['ps', 1e3],
  ['fs', 1]
]

/** Units the user can choose as the one assumed for a time typed without unit, smallest first. */
export const TIME_UNITS = ['fs', 'ps', 'ns', 'us', 'ms'] as const
export type TimeUnit = (typeof TIME_UNITS)[number]

/** Unit assumed for a time typed without one when nothing else was chosen. */
export const DEFAULT_TIME_UNIT: TimeUnit = 'ns'

/** Tell whether `s` is one of TIME_UNITS (lower case only). */
export function isTimeUnit(s: unknown): s is TimeUnit {
  return (TIME_UNITS as readonly unknown[]).includes(s)
}

/** Format a time given in femtoseconds. */
export function formatTime(fs: number): string {
  if (fs === 0) return '0 ns'
  const a = Math.abs(fs)
  for (const [u, f] of UNITS) {
    if (a >= f) return `${+(fs / f).toFixed(3)} ${u}`
  }
  return `${fs} fs`
}

/**
 * Parse "100 ns", "1.5us", "20" → femtoseconds; null if invalid. A number without unit is in
 * `defaultUnit`: `parseTime('100', 'ps')` is 100 000.
 */
export function parseTime(s: string, defaultUnit: TimeUnit = DEFAULT_TIME_UNIT): number | null {
  const m = s.trim().match(/^(\d+(?:\.\d+)?)\s*(fs|ps|ns|us|ms|sec|s)?$/i)
  if (!m) return null
  const unit = (m[2] ?? defaultUnit).toLowerCase().replace("sec", "s")
  const f = UNITS.find(([u]) => u === unit)![1]
  return Math.round(Number(m[1]) * f)
}
