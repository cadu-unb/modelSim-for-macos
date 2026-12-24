/**
 * Listing of the compiled `work` library, as GHDL reports it (`ghdl --dir`). Read only: it does
 * not compile and does not look at the source files.
 */
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import type { LibraryUnit } from '@shared/contract'
import type { Std } from '@shared/project'
import { FORCE_TB } from '@shared/simulation/force'
import { findGhdl, toolEnv, workDir } from './toolchain'

/** One line of the listing: `entity counter`, `architecture rtl of counter`, `package body p`. */
const UNIT_LINE = /^(entity|architecture|package body|package|configuration)\s+(\S+)(?:\s+of\s+(\S+))?\s*$/i

/**
 * Interpret the output of `ghdl --dir`: one unit per line, in the order GHDL gives them. Header
 * lines (they start with `#`) and anything else that is not a unit are skipped.
 */
export function parseLibraryListing(text: string): LibraryUnit[] {
  const units: LibraryUnit[] = []
  for (const line of text.split(/\r?\n/)) {
    const m = UNIT_LINE.exec(line.trim())
    if (!m) continue
    const unit: LibraryUnit = { kind: m[1].toLowerCase().replace(/\s+/, ' ') as LibraryUnit['kind'], name: m[2].toLowerCase() }
    if (m[3]) unit.of = m[3].toLowerCase()
    units.push(unit)
  }
  return units
}

/**
 * List the units of the `work` library of a project. Gives an empty list when GHDL is missing,
 * when the work directory does not exist or when GHDL cannot read it.
 */
export async function listLibrary(projectDir: string, std: Std): Promise<LibraryUnit[]> {
  const ghdl = findGhdl()
  const wd = workDir(projectDir, std)
  if (!ghdl || !existsSync(wd)) return []
  const text = await new Promise<string>((res) =>
    execFile(ghdl, ['--dir', `--std=${std}`, `--workdir=${wd}`], { cwd: projectDir, env: toolEnv() }, (err, out) => res(err ? '' : out))
  )
  // the testbench generated for `force` is analysed into the same library, but it is not the user's
  return parseLibraryListing(text).filter((u) => u.name !== FORCE_TB && u.of !== FORCE_TB)
}
