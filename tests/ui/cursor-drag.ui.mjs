/** After a run, dragging over the wave area moves cursor C1: its readout in the wave toolbar changes. */
import { drag, script, waitFor } from './helpers.mjs'

const CANVAS = '.wave-area canvas'
const READOUT = `document.querySelector('.wave-toolbar .cur.c1').textContent`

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
    return r.before !== r.middle && r.middle !== r.after && r.after !== 'C1: —'
  }
}
