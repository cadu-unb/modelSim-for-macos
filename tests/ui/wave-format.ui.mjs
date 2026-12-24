/**
 * Wave format file: `write format wave wave.do` saves the list (a divider, a signal with radix,
 * color and height, a group) as ModelSim `add wave` lines; after `delete wave *`, `do wave.do`
 * brings the same list back. A file as ModelSim writes it (path in another case, an option and a
 * command not supported, a signal that is not in the simulation) loads too: what was skipped goes
 * to the Transcript and the signal that does not exist is shown as missing.
 * Ends with that second list loaded, for the screenshot.
 */
import { script, transcriptLines, waitFor } from './helpers.mjs'

const NAMES = `[...document.querySelectorAll('.wave-names .wave-name .leaf')].map((l) => l.textContent)`
const INSIDE = `[...document.querySelectorAll('.wave-names .wave-name.in-group .leaf')].map((l) => l.textContent)`
const HEADERS = `[...document.querySelectorAll('.wave-names .wave-group')].map((g) => g.querySelector('.name').textContent + g.querySelector('.count').textContent)`
const LABELS = `[...document.querySelectorAll('.wave-names .wave-divider')].map((d) => d.textContent)`
const MISSING = `[...document.querySelectorAll('.wave-names .wave-name.missing .leaf')].map((l) => l.textContent)`
// kind and text of every row of the list, top to bottom
const ROWS = `[...document.querySelector('.wave-names').children].map((r) => r.className.split(' ')[0] + ':' + (r.querySelector('.leaf, .label, .name')?.textContent ?? ''))`

export default {
  name: 'wave-format',
  js: script(`
    const submit = (input, text) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.form.requestSubmit()
    }
    const command = (text) => submit(document.querySelector('.bottom form input'), text)
    const until = (test) =>
      new Promise((resolve, reject) => {
        const t0 = Date.now()
        const poll = () => {
          const v = test()
          if (v) resolve(v)
          else if (Date.now() - t0 > 10000) reject(new Error('timeout waiting for ' + test))
          else setTimeout(poll, 50)
        }
        poll()
      })
    const transcript = () => ${transcriptLines()}
    const line = (text) => transcript().find((l) => l.includes(text))
    const nameRow = (leaf) => [...document.querySelectorAll('.wave-names .wave-name')].find((r) => r.querySelector('.leaf').textContent === leaf)
    const heightOf = (leaf) => Math.round(nameRow(leaf).getBoundingClientRect().height)
    const state = () => ({ rows: ${ROWS}, headers: ${HEADERS}, inside: ${INSIDE}, labels: ${LABELS}, countHeight: heightOf('count') })

    await ${waitFor('.wave-names .wave-name', 60000)}
    const names = ${NAMES}
    const path = (leaf) => nameRow(leaf).title.split(' ')[0]
    const paths = { clk: path('clk'), count: path('count') }

    // a list with one of each thing the file holds
    command('add wave -divider "Clock and reset"')
    command('add wave -radix hex -color cyan count')
    command('add wave -group Control clk rst')
    await until(() => ${INSIDE}.length === 2)
    const before = state()

    // save: the Transcript names the file, under the project folder
    command('write format wave wave.do')
    const saved = await until(() => line('Wave format saved: '))
    const file = saved.slice(saved.indexOf('Wave format saved: ') + 'Wave format saved: '.length).trim()
    const text = await window.api.readFile(file)

    // empty the list and load the file: the list is the same again
    command('delete wave *')
    await until(() => document.querySelectorAll('.wave-names > *').length === 0)
    command('do wave.do')
    await until(() => line('Wave format loaded: '))
    await until(() => ${INSIDE}.length === 2)
    const after = state()
    const noWarnings = !transcript().some((l) => l.includes('wave.do: line'))

    // a file written by hand, the way ModelSim does it
    const dir = file.slice(0, file.lastIndexOf('/'))
    await window.api.writeFile(dir + '/modelsim.do', [
      'onerror {resume}',
      'quietly WaveActivateNextPane {} 0',
      'add wave -noupdate -divider {From ModelSim}',
      'add wave -noupdate -format Logic sim:' + paths.clk.toUpperCase(),
      'add wave -noupdate -group {Data bus} -radix hexadecimal -color magenta -height 48 ' + paths.count,
      'add wave -noupdate /tb/dut/nope',
      'foo bar',
      'TreeUpdate [SetDefaultTree]',
      'WaveRestoreCursors {{Cursor 1} {100 ns} 0}',
      'update'
    ].join('\\n'))
    command('do modelsim.do')
    await until(() => line('modelsim.do (3 signal(s))'))
    await until(() => ${MISSING}.length === 1)
    const modelsim = { ...state(), missing: ${MISSING}, clkFound: !nameRow('clk').classList.contains('missing') }
    const warnings = transcript().filter((l) => l.includes('modelsim.do')).map((l) => l.slice(l.indexOf('modelsim.do')))

    // a file that does not exist and a script that is not a format file
    command('do nothing.do')
    await until(() => line('ENOENT'))
    command('do run.tcl')
    await until(() => line('Usage: do <file.do>'))
    const unchanged = ${ROWS}.join() === modelsim.rows.join()
    await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)))

    return { names, before, file, text, after, noWarnings, modelsim, warnings, unchanged, tail: transcript().slice(-4) }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    const rest = r.names.filter((n) => !['clk', 'rst'].includes(n))
    const same = (got, want) => got.join() === want.join()
    const fileLines = r.text.split('\n')
    const checks = {
      signals: ['clk', 'rst', 'count'].every((n) => r.names.includes(n)),
      before: same(r.before.rows, [...rest.map((n) => 'wave-name:' + n), 'wave-divider:Clock and reset', 'wave-group:Control', 'wave-name:clk', 'wave-name:rst']),
      fileName: r.file.endsWith('/wave.do'),
      fileFrame: fileLines[0] === 'onerror {resume}' && fileLines.at(-2) === 'update' && fileLines.at(-1) === '',
      fileDivider: fileLines.includes('add wave -noupdate -divider {Clock and reset}'),
      fileStyle: fileLines.some((l) => /^add wave -noupdate -radix hexadecimal -color cyan \S+\/count$/.test(l)),
      fileGroup: fileLines.filter((l) => l.startsWith('add wave -noupdate -group {Control} -radix ')).length === 2,
      fileSize: fileLines.length === r.names.length + 4,
      roundTrip: JSON.stringify(r.after) === JSON.stringify(r.before),
      noWarnings: r.noWarnings,
      modelsimRows: same(r.modelsim.rows, ['wave-divider:From ModelSim', 'wave-name:clk', 'wave-group:Data bus', 'wave-name:count', 'wave-name:nope']),
      modelsimGroup: same(r.modelsim.headers, ['Data bus(1)']) && same(r.modelsim.inside, ['count']),
      modelsimTall: r.modelsim.countHeight === 48 && r.before.countHeight === 24,
      missing: same(r.modelsim.missing, ['nope']) && r.modelsim.clkFound,
      warnings: same(r.warnings, [
        'modelsim.do',
        'modelsim.do: line 4: option -format ignored',
        'modelsim.do: line 7: unknown command "foo bar", line skipped',
        'modelsim.do (3 signal(s)).',
        'modelsim.do are not in the current simulation.'
      ]),
      unchanged: r.unchanged
    }
    const failed = Object.keys(checks).filter((k) => !checks[k])
    if (failed.length) console.error('wave-format failed checks:', failed.join(', '), '\n', text)
    return !failed.length
  }
}
