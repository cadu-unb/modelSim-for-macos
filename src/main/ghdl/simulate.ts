/** `vsim` + `run`: elaborate the top entity and run it, dumping every signal to a VCD file. */
import { existsSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PERF_ENV, type SimulateResult } from '@shared/contract'
import type { Std } from '@shared/project'
import { FORCE_TB } from '@shared/simulation/force'
import { formatTime } from '@shared/waveform/time'
import { clearElaborated, elaborationKey, isElaborated, markElaborated } from './buildCache'
import { run, stopCurrent, type LogFn } from './process'
import { findGhdl, GHDL_MISSING_HINT, stdArgs, workDir } from './toolchain'

/** Safety limit for `run -all` with a testbench that never stops. */
export const RUN_ALL_TIMEOUT_MS = 60_000
/** Largest VCD the waveform viewer is asked to load. */
export const MAX_VCD_BYTES = 200e6

/**
 * Simulate from 0 up to `stopFs` femtoseconds, or until the testbench stops by itself ('all').
 * With `forceWrapperSrc` the generated force testbench is analysed and simulated instead of `top`.
 * `arch` names the architecture of `top` to elaborate (absent: the one GHDL takes by default, the
 * last analysed); the executable and the VCD are then `<top>-<arch>.sim` and `<top>-<arch>.vcd`.
 * Analysis and elaboration are skipped when the executable of the same elaboration is still there.
 * With time measurement on (PERF_ENV), a `perf:` line with the duration of each step follows a
 * run that reached the simulator.
 */
export async function simulate(
  projectDir: string,
  top: string,
  stopFs: number | 'all',
  std: Std,
  log: LogFn,
  forceWrapperSrc?: string,
  arch?: string
): Promise<SimulateResult & { exitCode?: number | null }> {
  const ghdl = findGhdl()
  if (!ghdl) {
    log('err', GHDL_MISSING_HINT)
    return { ok: false }
  }
  const wd = workDir(projectDir, std)
  if (!existsSync(wd)) {
    log('err', '** Error: work library is empty — compile the project first.')
    return { ok: false }
  }
  const base = arch ? `${top}-${arch}` : top
  const exe = join(wd, `${base}.sim`)
  const vcdPath = join(wd, `${base}.vcd`)
  log('cmd', `vsim work.${top}${arch ? `(${arch})` : ''}`)

  // durations of the steps, for the `perf:` line; nothing is recorded with measurement off
  const perf = process.env[PERF_ENV] === '1'
  const steps: string[] = []
  let stepStart = performance.now()
  const endStep = (name: string) => {
    if (!perf) return
    const now = performance.now()
    steps.push(`${name} ${(now - stepStart).toFixed(1)} ms`)
    stepStart = now
  }

  const unit = forceWrapperSrc ? FORCE_TB : top
  const key = elaborationKey(wd, unit, forceWrapperSrc, arch)
  // the executable of the last elaboration is still valid when neither the compiled library nor
  // the force testbench changed; GHDL cannot resume a run, so only the run itself is repeated
  if (!isElaborated(wd, key) || !existsSync(exe)) {
    // the executable is about to be rewritten: until that succeeds, no record may point at it
    clearElaborated(wd)
    if (forceWrapperSrc) {
      const wrapperPath = join(wd, `${FORCE_TB}.vhd`)
      writeFileSync(wrapperPath, forceWrapperSrc)
      const a = await run(ghdl, ['-a', ...stdArgs(std, wd), wrapperPath], projectDir, log)
      endStep('analyse-wrapper')
      if (a.code !== 0) {
        log('err', '** Error: could not apply the force commands (see messages above).')
        return { ok: false }
      }
    }
    // with forces the architecture is named inside the generated testbench, which is the unit elaborated
    const archArg = arch && !forceWrapperSrc ? [arch] : []
    const e = await run(ghdl, ['-e', ...stdArgs(std, wd), '-o', exe, unit, ...archArg], projectDir, log)
    endStep('elaborate')
    if (e.code !== 0) {
      log('err', `** Error: elaboration of ${top} failed.`)
      return { ok: false }
    }
    markElaborated(wd, key)
  }

  const args = [`--vcd=${vcdPath}`, '--ieee-asserts=disable-at-0']
  if (stopFs !== 'all') args.push(`--stop-time=${Math.round(stopFs / 1000)}ps`)
  log('cmd', stopFs === 'all' ? 'run -all' : `run ${formatTime(stopFs)}`)
  // keep the VCD loadable: stop the simulator if the dump grows beyond the limit
  let tooBig = false
  const watch = setInterval(() => {
    try {
      if (statSync(vcdPath).size > MAX_VCD_BYTES) {
        tooBig = true
        stopCurrent()
      }
    } catch {
      /* not created yet */
    }
  }, 250)
  stepStart = performance.now()
  const r = await run(exe, args, projectDir, log, { timeoutMs: stopFs === 'all' ? RUN_ALL_TIMEOUT_MS : 0 })
  endStep('run')
  clearInterval(watch)
  if (tooBig) {
    log('warn', `** Warning: waveform reached ${MAX_VCD_BYTES / 1e6} MB — simulation stopped there. Use a shorter run time.`)
  } else if (r.killed) {
    log('warn', `** Warning: simulation stopped (timeout of ${RUN_ALL_TIMEOUT_MS / 1000}s or user break). Showing waves up to that point.`)
  }
  // GHDL exits with non-zero on assertion failure / std.env.stop(1); the VCD is still useful.
  const ok = existsSync(vcdPath)
  if (r.code !== 0 && !r.killed) log('warn', `Simulator exited with code ${r.code}.`)
  if (ok) log('ok', `Waveform written: ${vcdPath}`)
  if (perf) log('info', `perf: ${steps.join(' · ')}`)
  return { ok, vcdPath: ok ? vcdPath : undefined, exitCode: r.code, forced: !!forceWrapperSrc }
}
