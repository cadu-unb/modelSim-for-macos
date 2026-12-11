/**
 * Promise front of the VCD parser: runs `parseVcd` in a web worker so the interface stays
 * responsive. It does not read the file nor cancel a parse already started.
 */
import { parseVcd, type VcdData } from '@shared/waveform/vcd'
import VcdWorker from './vcd.worker?worker'
import type { VcdWorkerReply } from './vcd.worker'

/**
 * Parse VCD text without blocking the interface thread.
 * Rejects with the parser's original message when the text cannot be parsed.
 */
export function parseVcdAsync(text: string): Promise<VcdData> {
  // no Worker outside the browser (vitest runs in Node): parse in place
  if (typeof Worker === 'undefined') {
    return new Promise((resolve) => resolve(parseVcd(text)))
  }
  return new Promise((resolve, reject) => {
    // one worker per parse: terminating it frees the copy of the text it holds
    const worker = new VcdWorker()
    worker.onmessage = (e: MessageEvent<VcdWorkerReply>) => {
      worker.terminate()
      if (e.data.ok) resolve(e.data.data)
      else reject(new Error(e.data.error))
    }
    // the worker script itself failed (load or uncaught error)
    worker.onerror = (e) => {
      worker.terminate()
      reject(new Error(e.message || 'VCD worker failed'))
    }
    worker.postMessage(text)
  })
}
