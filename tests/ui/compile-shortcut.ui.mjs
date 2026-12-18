/** Ctrl+B, the shortcut of Compile > Compile All, compiles the project: the Transcript reports it. */
import { key, script, transcriptLines, waitFor, waitUntil } from './helpers.mjs'

const FINISHED = `${transcriptLines()}.find((l) => l.includes('Compile finished'))`

export default {
  name: 'compile-shortcut',
  cmds: [],
  js: script(`
    await ${waitFor('.menubar .menu-title')}
    if (${FINISHED}) return 'already compiled before the shortcut'
    ${key('b', { ctrl: true })}
    return await ${waitUntil(FINISHED, 60000)}
  `),
  expect: (text) => text.includes('Compile finished')
}
