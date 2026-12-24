/**
 * A long run seen from far away: `run 2 ms` on the counter, then `F` fits the whole run in the
 * wave area, so every clock edge falls in a few screen points and is painted as dense blocks.
 * Checks that the wave window has rows, that the wave area was painted and that the screenshot
 * was written. A cursor drag ends the script: with VHDLSIM_PERF=1 its `perf: drag …` line is
 * returned too, which is how the painting time of this view is measured.
 */
import { existsSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { drag, key, script, sleep, transcriptLines, waitFor, waitUntil } from './helpers.mjs'

const CANVAS = '.wave-area canvas'
const SHOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'out', 'ui-shots', 'wave-dense.png')
/** a screenshot older than this is one left by an earlier run, not the one of this run */
const FRESH_MS = 120_000

export default {
  name: 'wave-dense',
  cmds: ['vsim counter_tb', 'run 2 ms'],
  js: script(`
    await ${waitFor('.wave-names .wave-name', 60000)}
    const canvas = await ${waitFor(CANVAS)}
    // the run is over once main reports the waveform file
    await ${waitUntil(`${transcriptLines()}.some((l) => l.includes('Waveform written'))`, 60000)}
    document.querySelector('.wave').focus()
    ${key('F')}
    const frame = () => new Promise((f) => requestAnimationFrame(f))
    await frame()
    await frame()
    // a painted wave area is not a single flat color
    const painted = () => {
      const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      const seen = new Set()
      for (let i = 0; i < d.length; i += 4) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2])
      return seen.size
    }
    const colors = painted()
    await ${drag(CANVAS, [0.2, 0.5], [0.8, 0.5], 40)}
    // the line of the drag reaches the Transcript on a later render
    await ${sleep(300)}
    const perf = ${transcriptLines()}.filter((l) => l.includes('perf: drag')).pop() ?? null
    return {
      rows: document.querySelectorAll('.wave-names .wave-name').length,
      width: canvas.getBoundingClientRect().width,
      colors,
      cursor: document.querySelector('.wave-toolbar .cur.active').textContent,
      perf
    }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    const shot = existsSync(SHOT) && Date.now() - statSync(SHOT).mtimeMs < FRESH_MS && statSync(SHOT).size > 0
    return r.rows > 0 && r.width > 0 && r.colors > 2 && r.cursor.startsWith('Cursor 1: ') && shot
  }
}
