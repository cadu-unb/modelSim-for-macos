/** Loads the session when the project or top changes and saves it (debounced) on every change. */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ForceCmd } from '@shared/simulation/force'
import { DEFAULT_TIME_UNIT, type TimeUnit } from '@shared/waveform/time'
import { api } from '../../services/api'
import type { Log } from '../transcript/useTranscript'
import type { Cursor } from '../waveform/cursors'
import type { WaveItem } from '../waveform/waveItems'
import { parseSession, serializeSession, sessionPath, type Session, type SimOptions } from './session'

const SAVE_DELAY_MS = 400

export function useSession(dir: string | null, top: string, log: Log) {
  const [waves, setWaves] = useState<WaveItem[]>([])
  const [forces, setForces] = useState<ForceCmd[]>([])
  // Cursors as last loaded from a session file. The wave window owns the live ones and reports
  // them through `saveCursors`, which keeps them in a ref: a state here would render the whole
  // application on every step of a cursor drag.
  const [cursors, setCursors] = useState<Cursor[]>([])
  /** architecture of the top to simulate; undefined = the one GHDL takes by default */
  const [arch, setArch] = useState<string | undefined>(undefined)
  /** unit of a time typed without one */
  const [timeUnit, setTimeUnit] = useState<TimeUnit>(DEFAULT_TIME_UNIT)
  const latest = useRef<Session>({ waves, forces, cursors })
  latest.current.waves = waves
  latest.current.forces = forces
  latest.current.arch = arch
  latest.current.timeUnit = timeUnit
  // saving starts only after the session of this dir/top was loaded (or found missing)
  const loadedFor = useRef<string | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  /** settles when the session of the current dir/top was read (or found missing) */
  const loading = useRef<Promise<void>>(Promise.resolve())
  /** options chosen for a top that is about to become the current one: they win over its saved session */
  const chosen = useRef<({ top: string } & SimOptions) | null>(null)
  /** advanced to save a session whose only change was made while it was still being read */
  const [saveRequest, setSaveRequest] = useState(0)

  /** Write the session file after a pause without further changes. */
  const scheduleSave = useCallback(() => {
    if (!dir || !top || loadedFor.current !== `${dir}|${top}`) return
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      api.writeFile(sessionPath(dir, top), serializeSession(latest.current)).catch(() => {})
    }, SAVE_DELAY_MS)
  }, [dir, top])

  /** Take the current cursors of the wave window and save them with the rest of the session. */
  const saveCursors = useCallback(
    (list: Cursor[]) => {
      if (list === latest.current.cursors) return
      latest.current.cursors = list
      scheduleSave()
    },
    [scheduleSave]
  )

  /**
   * Set the architecture and/or the default time unit of the entity `forTop`; a key left out of
   * `options` keeps its value. `forTop` may be the current top or the one being selected in the
   * same event: in that case the options are applied when its session is read, in its place.
   */
  const setSimOptions = useCallback(
    (forTop: string, options: SimOptions) => {
      if (forTop !== top) {
        chosen.current = { top: forTop, ...options }
        return
      }
      if ('arch' in options) setArch(options.arch)
      if (options.timeUnit) setTimeUnit(options.timeUnit)
    },
    [top]
  )

  useEffect(() => {
    const show = (list: Cursor[]) => {
      latest.current.cursors = list
      setCursors(list)
    }
    const picked = chosen.current?.top === top ? chosen.current : null
    chosen.current = null
    const pickedArch = !!picked && 'arch' in picked
    loadedFor.current = null
    setForces([])
    show([])
    setArch(pickedArch ? picked.arch : undefined)
    setTimeUnit(picked?.timeUnit ?? DEFAULT_TIME_UNIT)
    if (!dir || !top) return
    const key = `${dir}|${top}`
    loading.current = api
      .readFileIfExists(sessionPath(dir, top))
      .then((text) => {
        // no file yet: this project and top have no saved session
        if (text === null) return
        const s = parseSession(text)
        if (s.waves) setWaves(s.waves)
        if (s.forces) {
          setForces(s.forces)
          if (s.forces.length) log('info', `Restored ${s.forces.length} force command(s) for ${top} (type "force" to list, "noforce *" to clear).`)
        }
        if (s.cursors) show(s.cursors)
        if (s.arch && !pickedArch) setArch(s.arch)
        if (s.timeUnit && !picked?.timeUnit) setTimeUnit(s.timeUnit)
      })
      .catch(() => {})
      .finally(() => {
        loadedFor.current = key
        // what was picked is already in the state, so nothing else would trigger its saving
        if (picked) setSaveRequest((n) => n + 1)
      })
  }, [dir, top, log])

  useEffect(() => {
    scheduleSave()
    return () => clearTimeout(saveTimer.current)
  }, [scheduleSave, waves, forces, arch, timeUnit, saveRequest])

  /**
   * Wait for the session of the current project and top to be read. Call it after the render that
   * followed the change of top: a script that goes on before that would run with the forces of the
   * previous top.
   */
  const whenLoaded = useCallback(() => loading.current, [])

  return { waves, setWaves, forces, setForces, cursors, saveCursors, arch, timeUnit, setSimOptions, whenLoaded }
}
