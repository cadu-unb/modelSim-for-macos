/**
 * Time measurement of the interface, off by default (main turns it on with VHDLSIM_PERF=1 and
 * reports it in `WindowInfo.perf`). While off, nothing is measured, stored or logged.
 * It only measures and writes `perf:` lines to the Transcript; it never changes behaviour.
 */
import type { LogKind } from '@shared/contract'
import { api } from './api'

let enabled = false
let sink: ((kind: LogKind, text: string) => void) | null = null
/** duration in ms of the last measurement of each label */
const durations = new Map<string, number>()
/** start time of each pending mark */
const marks = new Map<string, number>()

/** Ask main whether measurement is on and send the `perf:` lines to `log` (the Transcript). */
export function startPerf(log: (kind: LogKind, text: string) => void): Promise<void> {
  sink = log
  return api.windowInfo().then((info) => {
    enabled = !!info.perf
  })
}

/** Tell whether time measurement is on. */
export function perfEnabled(): boolean {
  return enabled
}

/** Run `fn` and, with measurement on, keep its duration under `label` (read it with `lastMs`). */
export function time<T>(label: string, fn: () => T): T {
  if (!enabled) return fn()
  const t0 = performance.now()
  try {
    return fn()
  } finally {
    durations.set(label, performance.now() - t0)
  }
}

/** Same as `time`, for a function that returns a promise: measures until it settles. */
export async function timeAsync<T>(label: string, fn: () => Promise<T>): Promise<T> {
  if (!enabled) return fn()
  const t0 = performance.now()
  try {
    return await fn()
  } finally {
    durations.set(label, performance.now() - t0)
  }
}

/** Duration in ms of the last `time`/`timeAsync` of `label` (0 when it was never measured). */
export function lastMs(label: string): number {
  return durations.get(label) ?? 0
}

/** Start a stopwatch named `label`; `sinceMark` reads and clears it. No-op with measurement off. */
export function mark(label: string): void {
  if (enabled) marks.set(label, performance.now())
}

/** Ms elapsed since `mark(label)`, clearing the mark; null when there is no pending mark. */
export function sinceMark(label: string): number | null {
  const t0 = marks.get(label)
  if (t0 === undefined) return null
  marks.delete(label)
  return performance.now() - t0
}

/** Format a duration for a `perf:` line: milliseconds with one decimal, e.g. `12.3`. */
export function formatMs(ms: number): string {
  return ms.toFixed(1)
}

/** Write `perf: <text>` to the Transcript. No-op with measurement off. */
export function perfLog(text: string): void {
  if (enabled) sink?.('info', `perf: ${text}`)
}
