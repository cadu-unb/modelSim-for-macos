/** `vcom`: analyse project files into the work library — all of them, the selected ones or only what changed. */
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { basename } from 'node:path'
import { PERF_ENV, type CompileMode, type CompileResult } from '@shared/contract'
import type { Diagnostic, Std } from '@shared/project'
import { scanUnits } from '@shared/vhdl/scan'
import { bumpCompile } from './buildCache'
import { analysedFiles, clearCompileState, fileMtime, forgetAnalysed, isOutOfDate, markAnalysed } from './compileState'
import { parseDiagnostics } from './diagnostics'
import { run, type LogFn } from './process'
import { findGhdl, GHDL_MISSING_HINT, stdArgs, workDir } from './toolchain'

/** Order heuristics: packages first, then entities with ports, testbenches last. */
export function orderFiles(files: string[], read = (f: string) => readFileSync(f, 'utf8')): string[] {
  const rank = (f: string) => {
    try {
      const u = scanUnits(read(f))
      if (u.packages.length) return 0
      if (u.entities.some((e) => !e.hasPorts)) return 2
      return 1
    } catch {
      return 1
    }
  }
  return files
    .map((f) => [rank(f), f] as const)
    .sort((a, b) => a[0] - b[0])
    .map((x) => x[1])
}

/**
 * Analyse project files into the work library; `mode` chooses which ones (default: all).
 *
 * - `'all'`: wipe the work directory and analyse every file of `files`.
 * - `'selected'`: keep the directory and analyse only `files`. The files already analysed that
 *   come after them in compile order may depend on them, so they become out of date.
 * - `'out-of-date'`: keep the directory; `files` is the whole project. Analyse the first changed
 *   file in compile order and every file after it; with no changed file, analyse nothing.
 *
 * Without a work directory every mode behaves as `'all'`; so does `'out-of-date'` when nothing was
 * analysed there in this app session, because a library left by an earlier session cannot be
 * trusted. `compiled` of the result lists the files analysed, in compile order.
 *
 * Files that fail (e.g. a dependency not analysed yet) are retried until no more progress is
 * made, so the user never has to order files by hand. Only the final pass is reported.
 * With time measurement on (PERF_ENV), a `perf: compile` line with the duration of all passes follows.
 */
export async function compileFiles(projectDir: string, files: string[], std: Std, log: LogFn, mode: CompileMode = 'all'): Promise<CompileResult> {
  const ghdl = findGhdl()
  if (!ghdl) {
    log('err', GHDL_MISSING_HINT)
    return { ok: false, diagnostics: [], failed: files, compiled: [] }
  }
  const wd = workDir(projectDir, std)
  const wipe = mode === 'all' || !existsSync(wd) || (mode === 'out-of-date' && !analysedFiles(wd).length)
  if (wipe) {
    rmSync(wd, { recursive: true, force: true })
    mkdirSync(wd, { recursive: true })
    clearCompileState(wd)
  }

  let targets = orderFiles(files)
  if (!wipe && mode === 'out-of-date') {
    const firstChanged = targets.findIndex((f) => isOutOfDate(wd, f))
    if (firstChanged < 0) {
      log('info', 'Nothing to compile.')
      return { ok: true, diagnostics: [], failed: [], compiled: [] }
    }
    targets = targets.slice(firstChanged)
  }
  // the library changes: whatever was elaborated from it is no longer valid
  bumpCompile(wd)

  const startedAt = performance.now()
  let pending = targets
  const errorOut = new Map<string, string>()
  const warnOut = new Map<string, string>()
  let progress = true
  while (pending.length && progress) {
    progress = false
    const failed: string[] = []
    for (const f of pending) {
      // read before the analysis: a save made while GHDL runs must count as a change
      const mtimeMs = fileMtime(f)
      const r = await run(ghdl, ['-a', ...stdArgs(std, wd), f], projectDir, log, { quiet: true })
      if (r.code === 0) {
        progress = true
        errorOut.delete(f)
        if (r.output.trim()) warnOut.set(f, r.output)
        if (mtimeMs !== null) markAnalysed(wd, f, mtimeMs)
      } else {
        failed.push(f)
        errorOut.set(f, r.output)
        forgetAnalysed(wd, f)
      }
    }
    pending = failed
  }
  const compileMs = performance.now() - startedAt

  if (!wipe && mode === 'selected') {
    // GHDL marks the units that use a re-analysed one as obsolete; without the whole project
    // here, the files recorded after a target in compile order stand for "may use it"
    const known = orderFiles([...new Set([...analysedFiles(wd), ...targets])])
    const firstTarget = known.findIndex((f) => targets.includes(f))
    for (const f of known.slice(firstTarget + 1)) if (!targets.includes(f)) forgetAnalysed(wd, f)
  }

  const diagnostics: Diagnostic[] = []
  for (const f of targets) {
    const out = (warnOut.get(f) ?? '') + (errorOut.get(f) ?? '')
    const failed = errorOut.has(f)
    log('cmd', `vcom ${basename(f)}`)
    for (const l of out.split(/\r?\n/)) {
      if (!l.trim() || /ghdl(?:\S*)?:error: compilation error/.test(l)) continue
      log(/:error:/.test(l) || (failed && !/:warning:/.test(l)) ? 'err' : 'warn', l)
    }
    diagnostics.push(...parseDiagnostics(out).filter((d) => d.file === f || failed))
    log(failed ? 'err' : 'ok', failed ? `** Error: ${basename(f)} failed to compile.` : `-- Compiled ${basename(f)}`)
  }
  const errors = diagnostics.filter((d) => d.severity === 'error').length
  const warnings = diagnostics.filter((d) => d.severity === 'warning').length
  const ok = pending.length === 0
  log(ok ? 'ok' : 'err', `Compile ${ok ? 'finished' : 'FAILED'}: ${targets.length} file(s), Errors: ${errors}, Warnings: ${warnings}`)
  if (process.env[PERF_ENV] === '1') log('info', `perf: compile ${compileMs.toFixed(1)} ms (${targets.length} files)`)
  return { ok, diagnostics, failed: pending, compiled: targets }
}
