/**
 * Web worker that parses VCD text off the interface thread, so a large file does not freeze the
 * window. Receives the text in one message and answers with one `VcdWorkerReply`; it does not
 * read files. Used only through `parseVcdAsync`.
 */
import { parseVcd, type VcdData } from '@shared/waveform/vcd'

/** The single answer of the worker: the parsed data, or the message of the error thrown. */
export type VcdWorkerReply = { ok: true; data: VcdData } | { ok: false; error: string }

self.onmessage = (e: MessageEvent<string>) => {
  let reply: VcdWorkerReply
  try {
    reply = { ok: true, data: parseVcd(e.data) }
  } catch (err) {
    reply = { ok: false, error: err instanceof Error ? err.message : String(err) }
  }
  self.postMessage(reply)
}
