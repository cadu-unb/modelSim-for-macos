/**
 * Domain model shared by the main process and the interface: a project is a folder of VHDL
 * files; each file holds design units (entities, architectures, packages) and gets compile
 * diagnostics.
 */

/** VHDL standard passed to GHDL (`--std=`). */
export type Std = '08' | '93c'

export type FileKind = 'design' | 'testbench' | 'package'

export interface EntityInfo {
  /** lower-case entity name */
  name: string
  hasPorts: boolean
  /** names of `in`/`inout` ports: they stay 'U' when this entity is simulated as top */
  inputs: string[]
  /** simulation top candidate: no inputs and not instantiated by another project file */
  top: boolean
}

/** An `architecture <name> of <entity> is` unit; both names in lower case. */
export interface ArchitectureInfo {
  name: string
  /** entity it implements; may be declared in another file */
  entity: string
}

export interface ProjectFile {
  /** absolute path */
  path: string
  /** path relative to the project folder */
  rel: string
  kind: FileKind
  entities: EntityInfo[]
  /** lower-case names of the packages declared in this file */
  packages: string[]
  architectures: ArchitectureInfo[]
  /**
   * modification time on disk, in ms since the epoch: a different value means the file changed.
   * Filled when the project folder is read (main/project/files.ts); absent in a list that was
   * only classified from text
   */
  mtimeMs?: number
}

export interface Diagnostic {
  file: string
  line: number
  col: number
  severity: 'error' | 'warning' | 'note'
  message: string
}
