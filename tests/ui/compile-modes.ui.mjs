/**
 * The three ways to compile. Compile All (toolbar) compiles both files; Compile (toolbar) right
 * after finds nothing to do. A testbench changed outside the app shows `?` after a refresh and
 * `vcom` recompiles only it; `vcom counter.vhd` compiles that file alone. The Compile menu lists
 * the three items. The script ends with the testbench changed again, so the screenshot shows `?`.
 */
import { script, transcriptLines, waitFor, waitUntil } from './helpers.mjs'

const LINES = transcriptLines()
const STATUS = `Object.fromEntries([...document.querySelectorAll('.panel-project .project .file')].map((f) => [f.querySelector('.fname').textContent.trim(), f.querySelector('.st').className.replace('st ', '') + f.querySelector('.st').textContent]))`

export default {
  name: 'compile-modes',
  cmds: [],
  js: script(`
    const submit = (text) => {
      const input = document.querySelector('.bottom form input')
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.form.requestSubmit()
    }
    const button = (label) => [...document.querySelectorAll('.toolbar button')].find((b) => b.textContent.trim() === label)
    /** wait for one more line containing \`text\` and give the Transcript lines added since \`from\` */
    const linesAfter = async (from, text) => {
      await ${waitUntil(`${LINES}.slice(from).some((l) => l.includes(text))`, 60000)}
      await ${waitUntil(`!button('Compile').disabled`)}
      return ${LINES}.slice(from)
    }
    /** change the testbench on disk, as another program would, and refresh the file list */
    const touchTestbench = async () => {
      const path = document.querySelector('.panel-project .project .panel-title span[title]').title + '/counter_tb.vhd'
      await window.api.writeFile(path, (await window.api.readFile(path)) + '-- changed outside the app\\n')
      document.querySelector('.panel-project .project button[title="Refresh file list"]').click()
      await ${waitUntil(`${STATUS}['counter_tb.vhd'].startsWith('stale')`)}
    }

    await ${waitFor('.panel-project .project .file')}
    await ${waitUntil(`button('Compile') && !button('Compile').disabled`)}
    const toolbar = ['Compile', 'Compile All'].map((l) => !!button(l))

    let from = ${LINES}.length
    button('Compile All').click()
    const all = (await linesAfter(from, 'Compile finished')).filter((l) => l.includes('vcom ') || l.includes('Compile finished'))
    const afterAll = ${STATUS}

    from = ${LINES}.length
    button('Compile').click()
    const nothing = (await linesAfter(from, 'Nothing to compile.')).filter((l) => l.includes('vcom counter'))

    await touchTestbench()
    const stale = ${STATUS}

    from = ${LINES}.length
    submit('vcom')
    const outOfDate = (await linesAfter(from, 'Compile finished')).filter((l) => l.includes('vcom ') || l.includes('Compile finished'))
    const afterOutOfDate = ${STATUS}

    from = ${LINES}.length
    submit('vcom counter.vhd')
    const selected = (await linesAfter(from, 'Compile finished')).filter((l) => l.includes('vcom ') || l.includes('Compile finished'))

    const title = [...document.querySelectorAll('.menubar .menu-title')].find((t) => t.textContent === 'Compile')
    title.click()
    await ${waitFor('.menu-popup .menu-item')}
    const menu = [...document.querySelectorAll('.menu-popup .menu-item')].map((i) => i.textContent)
    title.click()

    await touchTestbench()
    return { toolbar, all, afterAll, nothing, stale, outOfDate, afterOutOfDate, selected, menu, end: ${STATUS} }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    const has = (lines, part) => lines.some((l) => l.includes(part))
    return (
      r.toolbar.every(Boolean) &&
      has(r.all, 'vcom counter.vhd') && has(r.all, 'vcom counter_tb.vhd') && has(r.all, 'Compile finished: 2 file(s)') &&
      r.afterAll['counter.vhd'] === 'ok✓' && r.afterAll['counter_tb.vhd'] === 'ok✓' &&
      r.nothing.length === 0 &&
      r.stale['counter.vhd'] === 'ok✓' && r.stale['counter_tb.vhd'] === 'stale?' &&
      !has(r.outOfDate, 'vcom counter.vhd') &&
      has(r.outOfDate, 'vcom counter_tb.vhd') && has(r.outOfDate, 'Compile finished: 1 file(s)') &&
      r.afterOutOfDate['counter_tb.vhd'] === 'ok✓' &&
      has(r.selected, 'Compile finished: 1 file(s)') && !has(r.selected, 'vcom counter_tb.vhd') &&
      r.menu.length === 3 && r.menu[0].startsWith('Compile Selected') && r.menu[1] === 'Compile Out-of-DateCtrl+B' && r.menu[2] === 'Compile AllCtrl+Shift+B' &&
      r.end['counter_tb.vhd'] === 'stale?'
    )
  }
}
