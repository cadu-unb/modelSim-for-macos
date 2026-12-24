/**
 * Dialog of Simulate → Start Simulation…: shows the compiled `work` library as GHDL lists it and
 * asks for the entity, its architecture and the default time unit. It reads the library and can
 * ask for a compilation; it does not start, run or change a simulation: the choice goes to `onOk`.
 */
import { useCallback, useEffect, useState } from 'react'
import type { LibraryUnit } from '@shared/contract'
import type { Std } from '@shared/project'
import { TIME_UNITS, type TimeUnit } from '@shared/waveform/time'
import { api } from '../../services/api'

/** The simulation resolution: GHDL's LLVM and GCC back-ends refuse `--time-resolution`, so it cannot be chosen. */
export const FIXED_RESOLUTION = '1 fs (fixed by this GHDL build)'
const RESOLUTION_HINT = 'The installed GHDL does not allow another resolution: every simulation runs with 1 fs.'

/** Only one library exists; the dialog already lists libraries so that others can be added later. */
const LIBRARIES = ['work']

interface Props {
  /** project folder (absolute path) */
  dir: string
  std: Std
  /** current top entity: the one selected when the dialog opens */
  top: string
  /** architecture currently chosen for `top`, if any */
  arch: string | undefined
  /** current default time unit */
  timeUnit: TimeUnit
  /** the library does not match the sources (never compiled, compile error, or files changed since) */
  needsCompile: boolean
  /** a compilation or a run is in progress */
  busy: boolean
  /** compile what is out of date; resolves when the compilation is over */
  onCompile: () => Promise<unknown>
  /** called with the choice, after the dialog has closed; `arch` is undefined for an entity without architecture in the library */
  onOk: (entity: string, arch: string | undefined, timeUnit: TimeUnit) => void
  onClose: () => void
}

interface Choice {
  entity: string
  arch: string | undefined
}

/**
 * Render the dialog. The entity selected at first is the current top, with its current
 * architecture; an entity with several architectures and none chosen gets the last one listed.
 */
export default function StartSimulationDialog({ dir, std, top, arch, timeUnit, needsCompile, busy, onCompile, onOk, onClose }: Props) {
  /** units of the library; null while they are being read */
  const [units, setUnits] = useState<LibraryUnit[] | null>(null)
  /** what the user clicked; null = nothing yet, the default choice applies */
  const [picked, setPicked] = useState<Choice | null>(null)
  const [unit, setUnit] = useState<TimeUnit>(timeUnit)

  const load = useCallback(async () => {
    try {
      setUnits(await api.listLibrary(dir, std))
    } catch {
      setUnits([])
    }
  }, [dir, std])
  useEffect(() => void load(), [load])

  const entities = (units ?? []).filter((u) => u.kind === 'entity').map((u) => u.name)
  const packages = (units ?? []).filter((u) => u.kind === 'package').map((u) => u.name)
  const architecturesOf = (entity: string) => (units ?? []).filter((u) => u.kind === 'architecture' && u.of === entity).map((u) => u.name)
  /** The entity with the architecture it gets when none is clicked: the current one of the top, else the last listed. */
  const withDefaultArch = (entity: string): Choice => {
    const list = architecturesOf(entity)
    return { entity, arch: entity === top && arch && list.includes(arch) ? arch : list[list.length - 1] }
  }
  const startEntity = entities.includes(top) ? top : entities[0]
  // a click made before a compilation may name a unit that is no longer in the library
  const pickedStillThere = !!picked && entities.includes(picked.entity) && (!picked.arch || architecturesOf(picked.entity).includes(picked.arch))
  const choice: Choice | null = pickedStillThere ? picked : startEntity ? withDefaultArch(startEntity) : null

  const compile = async () => {
    try {
      await onCompile()
    } finally {
      await load()
    }
  }

  const warning = units === null ? null : !entities.length ? 'The work library is empty.' : needsCompile ? 'The work library is out of date.' : null

  return (
    <div className="modal-back" onMouseDown={onClose}>
      <form
        className="modal start-sim"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        onSubmit={(e) => {
          e.preventDefault()
          if (!choice) return
          onClose()
          onOk(choice.entity, choice.arch, unit)
        }}
      >
        <div>Start Simulation</div>

        <div className="field-label">Library</div>
        <div className="start-sim-library">
          <div className="start-sim-list">
            {LIBRARIES.map((l) => (
              <div key={l} className="lib-root sel">
                {l}
              </div>
            ))}
          </div>
          <div className="dim start-sim-where">
            <div className="start-sim-path" title={`${dir}/.vhdlsim/work-${std}`}>{`${dir}/.vhdlsim/work-${std}`}</div>
            <div>{std === '08' ? 'VHDL-2008' : 'VHDL-93'}</div>
          </div>
        </div>

        <div className="field-label">Design unit</div>
        <div className="start-sim-list start-sim-units">
          {units === null && <div className="dim pad">Reading the library…</div>}
          {entities.map((e) => [
            <div key={`e:${e}`} className={'lib-item entity' + (choice?.entity === e ? ' sel' : '')} onClick={() => setPicked(withDefaultArch(e))}>
              <span className="badge entity">ENT</span>
              <span className="fname">{e}</span>
            </div>,
            ...architecturesOf(e).map((a) => (
              <div
                key={`a:${e}/${a}`}
                className={'lib-item architecture' + (choice?.entity === e && choice.arch === a ? ' sel' : '')}
                style={{ paddingLeft: 24 }}
                onClick={() => setPicked({ entity: e, arch: a })}
              >
                <span className="badge architecture">ARCH</span>
                <span className="fname">{a}</span>
              </div>
            ))
          ])}
          {packages.length > 0 && <div className="lib-root">Packages (cannot be simulated)</div>}
          {packages.map((p) => (
            <div key={`p:${p}`} className="lib-item package disabled">
              <span className="badge package">PKG</span>
              <span className="fname">{p}</span>
            </div>
          ))}
        </div>
        {warning && (
          <div className="start-sim-warning">
            <span>{warning} Compile the project to list its design units.</span>
            <button type="button" disabled={busy} onClick={() => void compile()}>
              Compile
            </button>
          </div>
        )}

        <div className="start-sim-options">
          <span className="field-label">Resolution</span>
          <span className="start-sim-resolution" title={RESOLUTION_HINT}>
            {FIXED_RESOLUTION}
          </span>
          <span className="field-label">Default time unit</span>
          <select value={unit} onChange={(e) => setUnit(e.target.value as TimeUnit)} title="Unit of a time typed without one: run, the run length field and force">
            {TIME_UNITS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
        <div className="dim">{RESOLUTION_HINT}</div>

        <div className="modal-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary" disabled={!choice || busy} autoFocus>
            OK
          </button>
        </div>
      </form>
    </div>
  )
}
