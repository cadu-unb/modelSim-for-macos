/**
 * Compile → simulate → load waveform. Owns the simulation state (time, busy flag, last VCD,
 * diagnostics) and the force commands; talks to GHDL through the api service.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CompileMode } from '@shared/contract'
import type { EntityInfo, Diagnostic, ProjectFile, Std } from '@shared/project'
import { addForce, describeForce, parseForce, removeForces, unwrapForcedVcd, type ForceCmd } from '@shared/simulation/force'
import { formatTime, parseTime, type TimeUnit } from '@shared/waveform/time'
import type { VcdData } from '@shared/waveform/vcd'
import { api, errorMessage } from '../../services/api'
import { formatMs, lastMs, mark, perfEnabled, perfLog, startPerf, timeAsync } from '../../services/perf'
import type { FileStatus } from '../project/ProjectPanel'
import type { Log } from '../transcript/useTranscript'
import { parseVcdAsync } from '../waveform/parseVcdAsync'
import { itemsForData, type WaveItem } from '../waveform/waveItems'
import { forceError, RUN_ALL_WITH_REPEAT, undrivenWarnings } from './checks'

/** status bar text while a VCD is read and parsed */
const LOADING_WAVEFORM = 'Loading waveform…'

/** Outcome of the last compilation of one file. */
interface CompiledFile {
  result: 'ok' | 'warning' | 'error'
  /** modification time the file had when it was compiled; another value in the file list means it changed since */
  mtimeMs: number | undefined
}

export interface SimulationDeps {
  log: Log
  dir: string | null
  top: string
  /** architecture of `top` to simulate; absent = the one GHDL takes by default */
  arch: string | undefined
  /** unit of a time typed without one (run length, `force` times) */
  timeUnit: TimeUnit
  topEntity: EntityInfo | undefined
  entities: EntityInfo[]
  files: ProjectFile[]
  refreshFiles: () => Promise<ProjectFile[]>
  /** save unsaved editor tabs; returns how many were saved */
  saveEditors: () => Promise<number>
  hasUnsaved: boolean
  openAt: (file: string, line: number, col: number) => void
  showWave: () => void
  session: {
    forces: ForceCmd[]
    setForces: (f: ForceCmd[] | ((f: ForceCmd[]) => ForceCmd[])) => void
    setWaves: (w: WaveItem[] | ((w: WaveItem[]) => WaveItem[])) => void
  }
}

export function useSimulation(d: SimulationDeps) {
  const [std, setStdState] = useState<Std>('08')
  const [compiledOk, setCompiledOk] = useState(false)
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([])
  /** last compilation of each file, by path; a file not in the map was not compiled */
  const [compiled, setCompiled] = useState<Record<string, CompiledFile>>({})
  const [runLength, setRunLength] = useState('100 ns')
  const [simTime, setSimTime] = useState(0)
  const [busy, setBusy] = useState<string | null>(null)
  const [vcd, setVcd] = useState<VcdData | null>(null)
  const [vcdTitle, setVcdTitle] = useState('')
  const { log, session } = d
  /**
   * Number of the latest `loadVcd` call; an older call sees it changed and drops its result.
   * Clearing the waveform (`reset`, `resetRun`, `restart`) also advances it.
   */
  const loadSeq = useRef(0)
  /** Drop the result of a waveform load still in progress, so it cannot paint over a cleared window. */
  const cancelLoad = () => void loadSeq.current++

  useEffect(() => void startPerf(log), [log])

  /**
   * Compile status of each compiled file, by path. `stale` is not stored: a file is stale while
   * its modification time in the file list differs from the one it was compiled with, which
   * covers a save in the editor and a change made outside the app (seen on the next refresh).
   */
  const status = useMemo(() => {
    const st: Record<string, FileStatus> = {}
    for (const f of d.files) {
      const c = compiled[f.path]
      if (c) st[f.path] = f.mtimeMs !== c.mtimeMs ? 'stale' : c.result
    }
    return st
  }, [compiled, d.files])
  const hasStale = Object.values(status).includes('stale')
  /** the work library does not match the saved sources: nothing compiled yet, a failed compilation or a file changed since */
  const needsCompile = !compiledOk || hasStale

  /** Sources changed: the next run recompiles. */
  const invalidate = () => setCompiledOk(false)

  const setStd = (s: Std) => {
    setStdState(s)
    invalidate()
  }

  /** Forget everything about a project (new folder opened). */
  const reset = () => {
    cancelLoad()
    setDiagnostics([])
    setCompiled({})
    setCompiledOk(false)
    setSimTime(0)
    setVcd(null)
    session.setWaves([])
  }

  /** The top changed: start a fresh simulation with an empty wave list. */
  const resetRun = () => {
    cancelLoad()
    setSimTime(0)
    setVcd(null)
    session.setWaves([])
  }

  /** A file was renamed or deleted. */
  const forgetFile = (path: string) => {
    setCompiled((s) => {
      const n = { ...s }
      delete n[path]
      return n
    })
    setDiagnostics((ds) => ds.filter((x) => x.file !== path))
    invalidate()
  }

  // ---------- compile ----------
  /**
   * Save the editors and compile: every file (`all`), the files changed since their last
   * compilation and the ones after them (`out-of-date`), or only the project file whose absolute
   * path is `selected` (`selected`). Returns whether everything analysed compiled.
   */
  const compile = async (mode: CompileMode, selected?: string): Promise<boolean> => {
    if (!d.dir || busy) return false
    if (await d.saveEditors()) invalidate()
    const list = (await d.refreshFiles()) ?? d.files
    const targets = mode === 'selected' ? list.filter((f) => f.path === selected) : list
    if (!targets.length) {
      log('err', mode === 'selected' ? `** Error: ${selected ?? 'the selected file'} is not a VHDL file of this project.` : 'No VHDL files to compile.')
      return false
    }
    setBusy('Compiling…')
    try {
      const r = await api.compile(d.dir, targets.map((f) => f.path), std, mode)
      const analysed = new Set(r.compiled)
      // files left out of this compilation keep what their last one reported
      setDiagnostics((ds) => (mode === 'all' ? r.diagnostics : [...ds.filter((x) => !analysed.has(x.file)), ...r.diagnostics]))
      setCompiled((prev) => {
        const next = mode === 'all' ? {} : { ...prev }
        for (const f of list) {
          if (!analysed.has(f.path)) continue
          const ds = r.diagnostics.filter((x) => x.file === f.path)
          const result = r.failed.includes(f.path) ? 'error' : ds.some((x) => x.severity === 'warning') ? 'warning' : 'ok'
          next[f.path] = { result, mtimeMs: f.mtimeMs }
        }
        return next
      })
      // one selected file says nothing about the rest of the project: the next run checks again
      setCompiledOk(mode !== 'selected' && r.ok)
      const firstErr = r.diagnostics.find((x) => x.severity === 'error')
      if (firstErr) d.openAt(firstErr.file, firstErr.line, firstErr.col)
      return r.ok
    } finally {
      setBusy(null)
    }
  }

  // ---------- waveform ----------
  /**
   * Read and parse a VCD (parsing runs in a worker) and show it in the Wave window.
   * Returns null when a newer load started meanwhile: the stale result is dropped.
   * The caller owns the `busy` label (`LOADING_WAVEFORM`).
   */
  const loadVcd = async (path: string, title: string, top?: string, forced = false): Promise<VcdData | null> => {
    const seq = ++loadSeq.current
    const text = await timeAsync('read', () => api.readFile(path))
    if (seq !== loadSeq.current) return null
    // `parse` includes starting the worker and copying the result back
    const raw = await timeAsync('parse', () => parseVcdAsync(text))
    if (seq !== loadSeq.current) return null
    const data = forced && top ? unwrapForcedVcd(raw, top) : raw
    if (perfEnabled()) {
      const bytes = new TextEncoder().encode(text).length
      perfLog(`read ${formatMs(lastMs('read'))} ms · parse ${formatMs(lastMs('parse'))} ms (${bytes} bytes, ${data.signals.length} signals)`)
    }
    // the Wave window reports `first-draw` when it paints this data (see Waveform.tsx)
    mark('first-draw')
    setVcd(data)
    setVcdTitle(title)
    session.setWaves((ws) => itemsForData(ws, data, top))
    d.showWave()
    return data
  }

  const openVcd = async () => {
    const p = await api.openVcdDialog()
    if (!p) return
    session.setWaves([])
    log('cmd', `vsim -view ${p}`)
    // during a compile or run the label belongs to that operation, which also clears it
    const idle = !busy
    if (idle) setBusy(LOADING_WAVEFORM)
    try {
      await loadVcd(p, p.split('/').pop() ?? p)
    } catch (e) {
      log('err', `Could not read VCD: ${errorMessage(e)}`)
    } finally {
      if (idle) setBusy(null)
    }
  }

  // ---------- run ----------
  /** `run` (step: by `lengthFs` or the toolbar run length) or `run -all`. */
  const run = async (mode: 'step' | 'all', lengthFs?: number) => {
    if (!d.dir || busy) return
    const { top, arch, forces } = { top: d.top, arch: d.arch, forces: session.forces }
    if (!top) {
      log('err', '** Error: no top-level entity selected (use the Top selector or "vsim <entity>").')
      return
    }
    if (needsCompile || d.hasUnsaved) {
      if (!(await compile('out-of-date'))) return
    }
    let target: number | 'all' = 'all'
    if (mode === 'step') {
      const len = lengthFs ?? parseTime(runLength, d.timeUnit)
      if (!len) {
        log('err', `** Error: invalid run length "${runLength}" (e.g. 100 ns, 1 us).`)
        return
      }
      target = simTime + len
    }
    if (target === 'all' && forces.some((f) => f.repeat)) {
      log('err', RUN_ALL_WITH_REPEAT)
      return
    }
    const tops = d.entities.filter((e) => e.top).map((e) => e.name)
    for (const w of undrivenWarnings(d.topEntity, forces, tops)) log('warn', w)

    setBusy(target === 'all' ? 'Running -all…' : `Running to ${formatTime(target)}…`)
    try {
      const r = await api.simulate(d.dir, top, target, std, forces, arch)
      if (r.ok && r.vcdPath) {
        setBusy(LOADING_WAVEFORM)
        const data = await loadVcd(r.vcdPath, `${top} — ${r.vcdPath.split('/').pop()}${r.forced ? ' (forced)' : ''}`, top, r.forced)
        if (!data) return
        setSimTime(target === 'all' ? data.endTime * data.timescaleFs : target)
        if (target === 'all' && data.endTime === 0)
          log('warn', '** Warning: simulation ended at 0 ns — no events were scheduled (no clock/stimulus). Check the Top selection.')
      }
    } finally {
      setBusy(null)
    }
  }

  const restart = () => {
    cancelLoad()
    setSimTime(0)
    setVcd(null)
    log('cmd', 'restart')
    log('info', `Simulation time reset to 0 ns. Wave signals${session.forces.length ? ' and forces' : ''} kept.`)
  }

  /** `quit -sim`: unload the simulation. The project stays open and the wave list and the forces stay saved. */
  const quitSim = () => {
    cancelLoad()
    setSimTime(0)
    setVcd(null)
    setVcdTitle('')
    log('info', 'Simulation ended.')
  }

  const breakRun = async () => {
    const stopped = await api.stop()
    log(stopped ? 'warn' : 'info', stopped ? 'Break requested.' : 'Nothing is running.')
  }

  // ---------- force ----------
  const listForces = () => {
    if (!session.forces.length) log('info', 'No active forces.')
    session.forces.forEach((f) => log('info', describeForce(f)))
  }

  /** `force <args>`: applies from the current simulation time on the next run. */
  const force = (args: string) => {
    if (!d.top) return log('err', 'Select a top-level entity first.')
    const f = parseForce(args, simTime, d.timeUnit)
    if (typeof f === 'string') return log('err', `** Error: ${f}`)
    const err = forceError(f.signal, d.topEntity)
    if (err) return log('err', err)
    session.setForces((fs) => addForce(fs, f))
    log('info', `Forced ${f.signal}${simTime ? ` from ${formatTime(simTime)}` : ''}. Takes effect on the next run.`)
  }

  const noforce = (names: string[]) => {
    session.setForces((fs) => removeForces(fs, names))
    log('info', names.includes('*') ? 'All forces removed.' : `Force removed: ${names.join(', ')}.`)
  }

  return {
    std,
    setStd,
    compiledOk,
    needsCompile,
    diagnostics,
    status,
    runLength,
    setRunLength,
    simTime,
    busy,
    vcd,
    vcdTitle,
    invalidate,
    reset,
    resetRun,
    forgetFile,
    compile,
    run,
    restart,
    quitSim,
    breakRun,
    openVcd,
    listForces,
    force,
    noforce
  }
}
