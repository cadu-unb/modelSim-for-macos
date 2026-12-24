/**
 * Port directions of the current instance, for the Kind column of the Objects panel. The waveform
 * does not record them, so they are read from the VHDL sources of the project.
 */
import { useEffect, useMemo, useState } from 'react'
import { instanceEntity, scanPorts, type PortMode } from '@shared/vhdl/scan'
import type { VcdData } from '@shared/waveform/vcd'
import { api } from '../../services/api'
import { buildScopes, currentScope } from './scopes'

const NO_PORTS: ReadonlyMap<string, PortMode> = new Map()

/**
 * Map each port name (lower case) of the entity of the current instance to its mode.
 * `instance` is the scope key of the current instance, `top` the entity simulated as top and
 * `paths` the absolute paths of the project files. Empty when there is no waveform or the entity
 * is not found in those files.
 */
export function useInstancePorts(data: VcdData | null, instance: string, top: string, paths: string[]): ReadonlyMap<string, PortMode> {
  const [sources, setSources] = useState<string[]>([])
  const pathsKey = paths.join('\n')

  // read again for each new waveform: a run saves the editors first, so the files are what was simulated
  useEffect(() => {
    if (!data) return
    let stale = false
    const list = pathsKey ? pathsKey.split('\n') : []
    Promise.all(list.map((p) => api.readFile(p).catch(() => ''))).then((texts) => {
      if (!stale) setSources(texts)
    })
    return () => {
      stale = true
    }
  }, [data, pathsKey])

  return useMemo(() => {
    const path = data && currentScope(buildScopes(data), instance)?.path
    const entity = path && top ? instanceEntity(sources, top, path) : null
    if (!entity) return NO_PORTS
    return new Map(sources.flatMap((src) => scanPorts(src, entity)).map((p) => [p.name, p.mode]))
  }, [data, instance, top, sources])
}
