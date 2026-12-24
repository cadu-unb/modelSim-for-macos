/**
 * Dialog of File → Export to vibesim (.vsim)…: asks for the entity and the export mode, telling
 * under each mode what the result looks like and what VHDL it accepts. It reads the project files
 * only to choose the entity offered first; it does not translate or save anything: the choice goes
 * to `onExport`.
 */
import { useEffect, useState } from 'react'
import type { ProjectFile } from '@shared/project'
import { defaultExportEntity, exportableEntities } from './entities'
import { DEFAULT_EXPORT_MODE, EXPORT_MODES, exportMode, loadExportMode, type ExportModeId, type ExportSource } from './modes'
import { readSources } from './useVsimExport'

interface Props {
  /** the files of the open project */
  files: ProjectFile[]
  /** current top entity: it decides the entity selected when the dialog opens */
  top: string
  /** GHDL was found: without it the modes that run GHDL are shown disabled */
  ghdlAvailable: boolean
  /** called with the choice, after the dialog has closed */
  onExport: (entity: string, mode: ExportModeId) => void
  onClose: () => void
}

/**
 * Render the dialog. The entity selected at first follows `defaultExportEntity`; the mode, the
 * last one used, or the default one when the last one used needs a GHDL that was not found.
 */
export default function ExportDialog({ files, top, ghdlAvailable, onExport, onClose }: Props) {
  /** texts of the project files; empty until they are read (the default entity then ignores instantiations) */
  const [sources, setSources] = useState<ExportSource[]>([])
  /** what the user clicked; null = nothing yet, the default entity applies */
  const [picked, setPicked] = useState<string | null>(null)
  const [chosenMode, setMode] = useState<ExportModeId>(loadExportMode)
  const unavailable = (id: ExportModeId) => exportMode(id).needsGhdl && !ghdlAvailable
  const mode = unavailable(chosenMode) ? DEFAULT_EXPORT_MODE : chosenMode

  useEffect(() => {
    let stale = false
    readSources(files)
      .then((s) => !stale && setSources(s))
      .catch(() => {
        /* without the texts the default entity is still one of the list */
      })
    return () => {
      stale = true
    }
  }, [files])

  const entities = exportableEntities(files)
  const entity = picked ?? defaultExportEntity(files, top, sources)

  return (
    <div className="modal-back" onMouseDown={onClose}>
      <form
        className="modal export-vsim"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        onSubmit={(e) => {
          e.preventDefault()
          if (!entity) return
          onClose()
          onExport(entity, mode)
        }}
      >
        <div>Export to vibesim (.vsim)</div>

        <div className="field-label">Entity</div>
        <div className="export-vsim-entities">
          {entities.length === 0 && <div className="dim pad">No entity with ports in this project.</div>}
          {entities.map((e) => (
            <div key={e} className={'lib-item entity' + (entity === e ? ' sel' : '')} onClick={() => setPicked(e)}>
              <span className="badge entity">ENT</span>
              <span className="fname">{e}</span>
            </div>
          ))}
        </div>

        <div className="field-label">Mode</div>
        <div className="modal-choices export-vsim-modes">
          {EXPORT_MODES.map((m) => (
            <label key={m.id} className={unavailable(m.id) ? 'disabled' : undefined} title={unavailable(m.id) ? 'GHDL not found' : undefined}>
              <input type="radio" name="mode" value={m.id} checked={mode === m.id} disabled={unavailable(m.id)} onChange={() => setMode(m.id)} />
              <span>
                <span className="export-vsim-mode-label">
                  {m.label}
                  {unavailable(m.id) && <span className="export-vsim-mode-unavailable"> — GHDL not found</span>}
                </span>
                <span className="export-vsim-mode-description">{m.description}</span>
                <span className="export-vsim-mode-fact">
                  <b>Result:</b> {m.result}
                </span>
                <span className="export-vsim-mode-fact">
                  <b>Accepts:</b> {m.accepts}
                </span>
              </span>
            </label>
          ))}
        </div>

        <div className="modal-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary" disabled={!entity} autoFocus>
            Export…
          </button>
        </div>
      </form>
    </div>
  )
}
