/**
 * Translation of the VHDL that the synthesis of GHDL writes (`ghdl synth --out=raw-vhdl`) into the
 * vibesim circuit model, with every problem located in the code the user wrote. Runs no GHDL (see
 * main/ghdl/synth.ts) and has no translator of its own: it reuses translateVhdl.
 */
import { tokenize } from './expr'
import type { VsimProject } from './model'
import { translateVhdl, type Problem } from './translate'

/** `path` of a problem in a piece of the synthesized text that GHDL ties to no place of the user code. */
export const SYNTHESIZED_PATH = '<synthesized>'

/** The comment GHDL writes before a statement: `-- <file>:<line>:<column>` of the code it came from. */
const LOCATION = /^\s*--\s*(.+):(\d+):\d+\s*$/

/**
 * Map each line of `vhdl` that belongs to a statement preceded by a location comment to the file
 * and line that comment names. A statement goes up to its `;`, or to its `end process;`.
 */
function statementOrigins(vhdl: string): Map<number, { path: string; line: number }> {
  const tokens = tokenize(vhdl)
  const origins = new Map<number, { path: string; line: number }>()
  const word = (i: number, text: string) => tokens[i]?.kind === 'id' && tokens[i].text === text
  let first = 0
  vhdl.split('\n').forEach((text, index) => {
    const m = LOCATION.exec(text)
    if (!m) return
    while (first < tokens.length && tokens[first].line <= index + 1) first++
    if (first === tokens.length) return
    // a process may have a label before it: `name : process`
    const isProcess = word(first, 'process') || word(first + 2, 'process')
    let last = first
    if (isProcess) while (last < tokens.length - 1 && !(word(last, 'end') && word(last + 1, 'process'))) last++
    while (last < tokens.length - 1 && tokens[last].text !== ';') last++
    const origin = { path: m[1], line: Number(m[2]) }
    for (let line = tokens[first].line; line <= tokens[last].line; line++) origins.set(line, origin)
  })
  return origins
}

/**
 * Translate entity `top` of `vhdl`, the text `ghdl synth --out=raw-vhdl` wrote for a project, as
 * translateVhdl does. `path` and `line` of each problem are the ones of the location comment
 * before the statement it is in; a problem with no such comment has `SYNTHESIZED_PATH` and its
 * line in `vhdl`.
 *
 * Example: `translateSynthesized(result.vhdl, 'counter')`.
 */
export function translateSynthesized(vhdl: string, top: string): { project: VsimProject | null; problems: Problem[] } {
  const { project, problems } = translateVhdl([{ path: SYNTHESIZED_PATH, text: vhdl }], top)
  if (!problems.length) return { project, problems }
  const origins = statementOrigins(vhdl)
  return { project, problems: problems.map((p) => ({ ...p, ...origins.get(p.line) })) }
}
