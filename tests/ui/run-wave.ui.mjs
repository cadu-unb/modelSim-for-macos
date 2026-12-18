/** Run -All (no `cmds`) compiles, simulates and fills the wave window with signal rows. */
import { script, waitFor } from './helpers.mjs'

export default {
  name: 'run-wave',
  js: script(`
    await ${waitFor('.wave-names .wave-name', 60000)}
    return { signals: document.querySelectorAll('.wave-names .wave-name').length }
  `),
  expect: (text) => JSON.parse(text).signals > 0
}
