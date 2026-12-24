/** After a run, dragging over the wave area creates and moves the active cursor: its readout in the wave toolbar changes. */
import { drag, script, waitFor } from './helpers.mjs'

const CANVAS = '.wave-area canvas'
const READOUT = `document.querySelector('.wave-toolbar .cur.active').textContent`

export default {
  name: 'cursor-drag',
  js: script(`
    await ${waitFor('.wave-names .wave-name', 60000)}
    await ${waitFor(CANVAS)}
    const before = ${READOUT}
    await ${drag(CANVAS, [0.2, 0.5], [0.4, 0.5], 4)}
    const middle = ${READOUT}
    await ${drag(CANVAS, [0.4, 0.5], [0.8, 0.5])}
    return { before, middle, after: ${READOUT} }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    return r.before !== r.middle && r.middle !== r.after && r.before === '—' && r.after.startsWith('Cursor 1: ')
  }
}
