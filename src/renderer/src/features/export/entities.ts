/**
 * Which entities of a project can be exported to vibesim and which one is offered first. Pure
 * functions over the file list and the file texts; nothing here translates or reads the disk.
 */
import type { ProjectFile } from '@shared/project'
import { scanInstances } from '@shared/vhdl/scan'
import type { ExportSource } from './modes'

/** Names of the entities that have ports, in project order: a circuit needs pins to be exported. */
export function exportableEntities(files: ProjectFile[]): string[] {
  return [...new Set(files.flatMap((f) => f.entities.filter((e) => e.hasPorts).map((e) => e.name)))]
}

/**
 * Choose the entity exported when the user names none: the first exportable entity the current
 * `top` instantiates, when the top is a testbench (it has no ports); else the top itself, when it
 * has ports; else the first exportable entity. `sources` are the texts of the project files, read
 * to find what the testbench instantiates. Gives null when no entity of the project has ports.
 *
 * Example: top `counter_tb` holding `dut : entity work.counter` gives `counter`.
 */
export function defaultExportEntity(files: ProjectFile[], top: string, sources: ExportSource[]): string | null {
  const candidates = exportableEntities(files)
  if (candidates.includes(top)) return top
  const topFile = files.find((f) => f.entities.some((e) => e.name === top))
  const text = topFile && sources.find((s) => s.path === topFile.path)?.text
  const instantiated = text ? scanInstances(text).find((i) => candidates.includes(i.entity))?.entity : undefined
  return instantiated ?? candidates[0] ?? null
}
