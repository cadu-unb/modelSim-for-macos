/**
 * The Transcript stays scrolled to its end while long lines arrive: 40 unknown commands of 600
 * characters each produce wrapped command and error lines, and the distance to the end must be 0.
 */
import { script, transcriptLines } from './helpers.mjs'

const COUNT = 40
const LONG = 'x'.repeat(600)

export default {
  name: 'transcript-bottom',
  cmds: Array.from({ length: COUNT }, () => LONG),
  wait: 1000,
  js: script(`
    const body = document.querySelector('.transcript-body')
    const long = ${transcriptLines()}.filter((l) => l.includes(${JSON.stringify(LONG)}))
    return { distance: body.scrollHeight - body.scrollTop - body.clientHeight, longLines: long.length, scrollable: body.scrollHeight > body.clientHeight }
  `),
  // each command leaves two long lines: the command itself and the "Unknown command" error
  expect: (text) => {
    const r = JSON.parse(text)
    return r.distance === 0 && r.longLines === COUNT * 2 && r.scrollable
  }
}
