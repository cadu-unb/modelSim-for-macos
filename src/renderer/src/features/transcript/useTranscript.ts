/**
 * Transcript lines: everything logged by the interface and pushed by the main process.
 * Lines are queued and applied once per animation frame, not once per line.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { LogKind } from '@shared/contract'
import { api } from '../../services/api'
import { appendLines } from './appendLines'
import type { LogLine } from './Transcript'

const MAX_LINES = 5000
let nextId = 0

export type Log = (kind: LogKind, text: string) => void

/** Hold the Transcript lines; `log` queues a line for the next frame, `clear` drops shown and queued lines. */
export function useTranscript() {
  const [lines, setLines] = useState<LogLine[]>([])
  const queue = useRef<LogLine[]>([])
  const frame = useRef(0)

  const log: Log = useCallback((kind, text) => {
    queue.current.push({ id: ++nextId, kind, text })
    // A burst of lines (a `report` inside a loop) must cost one render, not one per line
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      // Taken out of the queue before the updater: React may run the updater twice
      const batch = queue.current
      queue.current = []
      setLines((prev) => appendLines(prev, batch, MAX_LINES))
    })
  }, [])

  // GHDL output streamed from the main process
  useEffect(() => api.onLog(log), [log])

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
    },
    []
  )

  const clear = useCallback(() => {
    queue.current = []
    setLines([])
  }, [])
  return { lines, log, clear }
}
