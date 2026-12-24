/** Loads the session when the project or top changes and saves it (debounced) on every change. */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ForceCmd } from '@shared/simulation/force'
import { api } from '../../services/api'
import type { Log } from '../transcript/useTranscript'
import type { Cursor } from '../waveform/cursors'
import type { WaveItem } from '../waveform/waveItems'
import { parseSession, serializeSession, sessionPath, type Session } from './session'

const SAVE_DELAY_MS = 400

export function useSession(dir: string | null, top: string, log: Log) {
  const [waves, setWaves] = useState<WaveItem[]>([])
  const [forces, setForces] = useState<ForceCmd[]>([])
  // Cursors as last loaded from a session file. The wave window owns the live ones and reports
  // them through `saveCursors`, which keeps them in a ref: a state here would render the whole
  // application on every step of a cursor drag.
  const [cursors, setCursors] = useState<Cursor[]>([])
  const latest = useRef<Session>({ waves, forces, cursors })
  latest.current.waves = waves
  latest.current.forces = forces
  // saving starts only after the session of this dir/top was loaded (or found missing)
  const loadedFor = useRef<string | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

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

  useEffect(() => {
    const show = (list: Cursor[]) => {
      latest.current.cursors = list
      setCursors(list)
    }
    loadedFor.current = null
    setForces([])
    show([])
    if (!dir || !top) return
    const key = `${dir}|${top}`
    api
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
      })
      .catch(() => {})
      .finally(() => {
        loadedFor.current = key
      })
  }, [dir, top, log])

  useEffect(() => {
    scheduleSave()
    return () => clearTimeout(saveTimer.current)
  }, [scheduleSave, waves, forces])

  return { waves, setWaves, forces, setForces, cursors, saveCursors }
}
