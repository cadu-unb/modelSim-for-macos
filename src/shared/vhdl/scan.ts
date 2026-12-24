/**
 * Lightweight scan of VHDL design units. It is not a parser: it is good enough to order files
 * for compilation, find testbenches, list the ports of an entity and tell which entity an instance is.
 */
import type { ArchitectureInfo } from '../project'

export interface ScannedEntity {
  name: string
  hasPorts: boolean
  inputs: string[]
}

export interface Units {
  entities: ScannedEntity[]
  packages: string[]
  architectures: ArchitectureInfo[]
  /** entity/component names this file instantiates (lower case) */
  instantiates: string[]
}

export const EMPTY_UNITS: Units = { entities: [], packages: [], architectures: [], instantiates: [] }

/** Source text without `--` and `/* … *\/` comments. */
export function stripComments(src: string): string {
  return src.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
}

/** Names of the `in`/`inout` ports of a port clause (mode omitted = in). */
function inputPorts(portClause: string): string[] {
  const out: string[] = []
  for (const decl of portClause.split(';')) {
    const m = decl.match(/([\w\s,]+?)\s*:(?!=)\s*(\w+)/)
    if (!m) continue
    if (/^(out|buffer|linkage)$/i.test(m[2])) continue
    out.push(
      ...m[1]
        .replace(/^[\s\S]*\bport\s*\(/i, '')
        .split(',')
        .map((x) => x.trim().toLowerCase())
        .filter(Boolean)
    )
  }
  return out
}

/** Direction of a port, as written in the port clause. */
export type PortMode = 'in' | 'out' | 'inout' | 'buffer' | 'linkage'

export interface ScannedPort {
  /** lower-case port name */
  name: string
  mode: PortMode
}

export interface ScannedInstance {
  /** lower-case label of the instantiation statement */
  label: string
  /** lower-case name of the instantiated entity (or component, taken as the entity of the same name) */
  entity: string
}

/** Text between the parenthesis that opens at `open` and the one that closes it. */
function insideParens(code: string, open: number): string {
  let depth = 0
  for (let i = open; i < code.length; i++) {
    if (code[i] === '(') depth++
    else if (code[i] === ')' && --depth === 0) return code.slice(open + 1, i)
  }
  return code.slice(open + 1)
}

/**
 * List the ports of entity `entity` (case ignored) declared in `src`, in the order they are
 * written; an omitted mode is `in`. Empty when `src` does not declare the entity or it has no ports.
 */
export function scanPorts(src: string, entity: string): ScannedPort[] {
  const code = stripComments(src)
  const re = /\bentity\s+(\w+)\s+is\b([\s\S]*?)\bend\b/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(code))) {
    if (m[1].toLowerCase() !== entity.toLowerCase()) continue
    const p = m[2].search(/\bport\s*\(/i)
    if (p < 0) return []
    const out: ScannedPort[] = []
    for (const decl of insideParens(m[2], m[2].indexOf('(', p)).split(';')) {
      const d = decl.match(/^\s*(?:signal\s+)?([\w\s,]+?)\s*:\s*(?:(in|out|inout|buffer|linkage)\b)?/i)
      if (!d) continue
      const mode = (d[2]?.toLowerCase() ?? 'in') as PortMode
      for (const name of d[1].split(',')) if (name.trim()) out.push({ name: name.trim().toLowerCase(), mode })
    }
    return out
  }
  return []
}

/**
 * List the instantiations in `src`, in the order they are written: `<label> : entity <lib>.<entity>`
 * and `<label> : [component] <name> generic|port map`.
 */
export function scanInstances(src: string): ScannedInstance[] {
  const re = /\b(\w+)\s*:\s*(?:entity\s+(?:\w+\.)?(\w+)|(?:component\s+)?(\w+)\s+(?:generic|port)\s+map\b)/gi
  return [...stripComments(src).matchAll(re)].map((x) => ({ label: x[1].toLowerCase(), entity: (x[2] ?? x[3]).toLowerCase() }))
}

/** The parts of `src` that are architectures of entity `entity` (lower case), each up to the next architecture or the end. */
function architecturesOf(src: string, entity: string): string[] {
  const code = stripComments(src)
  const starts = [...code.matchAll(/\barchitecture\s+\w+\s+of\s+(\w+)\s+is\b/gi)]
  return starts.flatMap((s, i) => (s[1].toLowerCase() === entity ? [code.slice(s.index, starts[i + 1]?.index)] : []))
}

/**
 * Find the entity of an instance of the simulation. `path` is the instance path as the waveform
 * gives it: the top first, then one label per level. The top is entity `top`; each level below is
 * looked up, by its label, among the instantiations in the architectures of its parent.
 * `sources` are the texts of the project files. Returns the lower-case entity name, or null when
 * a label is not found (e.g. a generate or block scope).
 */
export function instanceEntity(sources: string[], top: string, path: string[]): string | null {
  let entity = top.toLowerCase()
  for (const label of path.slice(1)) {
    const parent = entity
    const found = sources
      .flatMap((src) => architecturesOf(src, parent))
      .flatMap(scanInstances)
      .find((i) => i.label === label.toLowerCase())
    if (!found) return null
    entity = found.entity
  }
  return entity
}

/** List the design units declared in `src` (names in lower case) and the entities it instantiates. */
export function scanUnits(src: string): Units {
  const code = stripComments(src)
  const entities: ScannedEntity[] = []
  const re = /\bentity\s+(\w+)\s+is\b([\s\S]*?)\bend\b/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(code))) {
    const p = m[2].search(/\bport\s*\(/i)
    entities.push({ name: m[1].toLowerCase(), hasPorts: p >= 0, inputs: p >= 0 ? inputPorts(m[2].slice(p)) : [] })
  }
  const packages = [...code.matchAll(/\bpackage\s+(?!body\b)(\w+)\s+is\b/gi)].map((x) => x[1].toLowerCase())
  const architectures = [...code.matchAll(/\barchitecture\s+(\w+)\s+of\s+(\w+)\s+is\b/gi)].map((x) => ({
    name: x[1].toLowerCase(),
    entity: x[2].toLowerCase()
  }))
  const instantiates = [
    ...[...code.matchAll(/\bentity\s+\w+\.(\w+)/gi)].map((x) => x[1]),
    ...[...code.matchAll(/\b\w+\s*:\s*(?:component\s+)?(\w+)\s+(?:generic|port)\s+map\b/gi)].map((x) => x[1])
  ].map((x) => x.toLowerCase())
  return { entities, packages, architectures, instantiates: [...new Set(instantiates)] }
}
