/**
 * The export action: produces the circuit of one entity with the chosen mode (reading the project
 * files from disk, or asking GHDL for the synthesized design) and writes the `.vsim` file,
 * reporting to the Transcript. It does not save open editors (the caller does, before) and does
 * not open vibesim.
 */
import { useCallback } from 'react'
import type { LogKind } from '@shared/contract'
import type { ProjectFile, Std } from '@shared/project'
import { writeVsim } from '@shared/vsim/write'
import { api, errorMessage } from '../../services/api'
import { failureLines, fileMark, successLines, type ExportLine } from './messages'
import { exportMode, saveExportMode, type ExportModeId, type ExportSource } from './modes'

export interface VsimExportRequest {
  /** project folder (absolute path) */
  dir: string
  /** the files of the project, as listed now */
  files: ProjectFile[]
  /** lower-case name of the entity to export */
  entity: string
  mode: ExportModeId
  /** where to write, relative to `dir` or absolute; absent = ask with the native save dialog */
  file?: string
  /** VHDL standard the project is compiled with */
  std: Std
  /**
   * Compile the project if it changed since its last compilation; gives whether the work library
   * is up to date. Called only by a mode that synthesizes.
   */
  compile: () => Promise<boolean>
}

/** How an export ended: `cancelled` is the save dialog dismissed; a `failed` one is already reported in the Transcript. */
export type VsimExportOutcome = 'exported' | 'cancelled' | 'failed'

/** Read the text of every project file from disk. */
export function readSources(files: ProjectFile[]): Promise<ExportSource[]> {
  return Promise.all(files.map(async (f) => ({ path: f.path, text: await api.readFile(f.path) })))
}

/**
 * Give the function that runs one export and writes what happened with `log`. The mode of the
 * request becomes the last mode used, whatever the outcome.
 */
export function useVsimExport(log: (kind: LogKind, text: string) => void) {
  return useCallback(
    async ({ dir, files, entity, mode: modeId, file, std, compile }: VsimExportRequest): Promise<VsimExportOutcome> => {
      const mode = exportMode(modeId)
      saveExportMode(modeId)
      const report = (lines: ExportLine[]) => lines.forEach((l) => log(l.kind, l.text))
      const failed = (text: string): VsimExportOutcome => {
        log('err', text)
        return 'failed'
      }
      try {
        if (!files.some((f) => f.entities.some((e) => e.name === entity))) return failed(`Export to vibesim (${mode.label}) failed: entity "${entity}" not found in project files.`)
        const translation = await mode.translate({
          entity,
          sources: () => readSources(files),
          synthesize: async () => {
            if (!(await compile())) return null
            const r = await api.synthesize(dir, entity, std)
            return r.ok && r.vhdl !== undefined ? r.vhdl : null
          }
        })
        if (!translation || translation.problems.length || !translation.project) {
          report(failureLines(mode, entity, translation && translation.problems))
          return 'failed'
        }
        const content = `${fileMark(mode, entity)}\n${writeVsim(translation.project)}`
        let path: string | null
        if (file === undefined) path = await api.saveTextDialog(`${dir}/${entity}.vsim`, content, ['vsim'])
        else {
          path = /^(\/|[A-Za-z]:[\\/])/.test(file) ? file : `${dir}/${file}`
          await api.writeFile(path, content)
        }
        if (!path) return 'cancelled'
        report(successLines(mode, entity, path, translation.project))
        return 'exported'
      } catch (e) {
        return failed(`Export to vibesim (${mode.label}) failed: ${errorMessage(e)}`)
      }
    },
    [log]
  )
}
