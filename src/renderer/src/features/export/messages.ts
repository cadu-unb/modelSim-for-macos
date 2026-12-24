/**
 * The texts an export to vibesim leaves behind: the lines of the Transcript and the comment that
 * marks the written file. Pure functions; nothing here logs, translates or writes.
 */
import type { VsimProject } from '@shared/vsim/model'
import type { Problem } from '@shared/vsim/translate'
import { EXPORT_MODES, type ExportMode } from './modes'

/** A line for the Transcript. */
export interface ExportLine {
  kind: 'info' | 'err'
  text: string
}

/** The mode suggested when another one refuses a design: the one that takes any synthesizable VHDL. */
const FALLBACK_MODE: ExportMode = EXPORT_MODES.find((m) => m.needsGhdl)!

/**
 * Give the Transcript lines of an export that wrote nothing. `problems` are the constructs the
 * mode refused, one clickable `file:line:1:` line each; null means GHDL could not compile or
 * synthesize the design (its own messages are already in the Transcript). The last line is the
 * summary; the one of a mode that reads the code as written ends suggesting the Synthesized mode.
 */
export function failureLines(mode: ExportMode, entity: string, problems: Problem[] | null): ExportLine[] {
  const failed = `Export to vibesim (${mode.label}) failed:`
  if (!problems) return [{ kind: 'err', text: `${failed} GHDL could not synthesize ${entity}.` }]
  const hint = mode.id === FALLBACK_MODE.id ? '' : ` Try the ${FALLBACK_MODE.label} mode (export vsim -${FALLBACK_MODE.id}).`
  return [
    ...problems.map((p): ExportLine => ({ kind: 'err', text: `${p.path}:${p.line}:1: ${p.message}` })),
    { kind: 'err', text: `${failed} ${problems.length} unsupported construct(s).${hint}` }
  ]
}

/** Give the Transcript lines of an export written to `path`: what went where, the counts and the note of the mode. */
export function successLines(mode: ExportMode, entity: string, path: string, project: VsimProject): ExportLine[] {
  const components = project.circuits.reduce((n, c) => n + c.components.length, 0)
  const texts = [`Exported ${entity} to ${path} (${mode.label} mode)`, `${project.circuits.length} circuit(s), ${components} component(s).`]
  if (mode.exportedNote) texts.push(mode.exportedNote)
  return texts.map((text) => ({ kind: 'info', text }))
}

/**
 * Give the comment line written before the `.vsim` text, naming the mode and the entity. The
 * `.vsim` format skips lines that start with `#`.
 */
export function fileMark(mode: ExportMode, entity: string): string {
  return `# exported by VHDL Sim (${mode.label} mode) from ${entity}`
}
