/**
 * In-memory record of the files analysed into each work directory, so `compileFiles` can tell
 * which ones changed since. Nothing is persisted: in a new app session every file is out of date.
 */
import { statSync } from 'node:fs'

/** For each work directory: modification time (ms) each file had at its last successful analysis. */
const analysed = new Map<string, Map<string, number>>()

/** Modification time of `file` in ms, or null when it cannot be read. */
export function fileMtime(file: string): number | null {
  try {
    return statSync(file).mtimeMs
  } catch {
    return null
  }
}

/** Record that `file`, as it was at `mtimeMs`, is analysed in `wd`. */
export function markAnalysed(wd: string, file: string, mtimeMs: number): void {
  let files = analysed.get(wd)
  if (!files) analysed.set(wd, (files = new Map()))
  files.set(file, mtimeMs)
}

/** Forget the analysis of `file` in `wd`: it is out of date until analysed again. */
export function forgetAnalysed(wd: string, file: string): void {
  analysed.get(wd)?.delete(file)
}

/** Files with an analysis recorded in `wd`, in the order they were first recorded. */
export function analysedFiles(wd: string): string[] {
  return [...(analysed.get(wd)?.keys() ?? [])]
}

/**
 * Tell whether `file` must be analysed again in `wd`: it was never analysed there, or its
 * modification time is not the one recorded (a file that cannot be read counts as changed).
 */
export function isOutOfDate(wd: string, file: string): boolean {
  const recorded = analysed.get(wd)?.get(file)
  return recorded === undefined || fileMtime(file) !== recorded
}

/** Forget every analysis recorded for `wd` (the directory was wiped). */
export function clearCompileState(wd: string): void {
  analysed.delete(wd)
}
