/** Synthesis by GHDL: turn the compiled project into plain, regular VHDL text. Translates nothing (see shared/vsim/synthesized.ts). */
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import type { SynthesizeResult } from '@shared/contract'
import type { Std } from '@shared/project'
import type { LogFn } from './process'
import { findGhdl, GHDL_MISSING_HINT, stdArgs, toolEnv, workDir } from './toolchain'

/** Limit for one synthesis; a design that takes longer is given up. */
export const SYNTH_TIMEOUT_MS = 60_000
/** Largest synthesized text accepted, in bytes. */
const MAX_OUTPUT_BYTES = 64 * 1024 * 1024

/**
 * Synthesize entity `top` of the project `projectDir`, already compiled with standard `std`, and
 * return the VHDL GHDL writes (`--out=raw-vhdl`: one entity and one architecture per entity of the
 * design). On failure (GHDL missing, nothing compiled, unknown entity, design GHDL cannot
 * synthesize) returns `ok: false` and sends the reasons to `log` as errors.
 */
export function synthesize(projectDir: string, top: string, std: Std, log: LogFn): Promise<SynthesizeResult> {
  const ghdl = findGhdl()
  if (!ghdl) {
    log('err', GHDL_MISSING_HINT)
    return Promise.resolve({ ok: false })
  }
  const wd = workDir(projectDir, std)
  if (!existsSync(wd)) {
    log('err', '** Error: work library is empty — compile the project first.')
    return Promise.resolve({ ok: false })
  }
  const args = ['synth', ...stdArgs(std, wd), '--out=raw-vhdl', top]
  return new Promise((resolve) => {
    // execFile, not `run` of process.ts: the VHDL comes on stdout and must not be mixed with the messages on stderr
    execFile(ghdl, args, { cwd: projectDir, env: toolEnv(), timeout: SYNTH_TIMEOUT_MS, maxBuffer: MAX_OUTPUT_BYTES }, (error, stdout, stderr) => {
      if (!error) return resolve({ ok: true, vhdl: stdout })
      const lines = stderr.split(/\r?\n/).filter((l) => l.trim())
      // a timeout or a failure to start leaves stderr empty
      for (const l of lines.length ? lines : [`** Error: synthesis failed: ${error.message}`]) log('err', l)
      resolve({ ok: false })
    })
  })
}
