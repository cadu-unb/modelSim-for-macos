/**
 * Scripts: `do run.do` runs its commands in order, each one after the previous is over (the
 * compilation and the run included), shows them in the Transcript and reports a failing line with
 * the file and its number without stopping. `examine` prints values, `echo` prints text, a `do`
 * inside a `do` stops at 8 levels. Then `quit -sim` unloads the simulation, keeping the wave list,
 * and a second script runs again and zooms the wave window.
 * Ends with that zoom (0 to 100 ns) on screen, for the screenshot.
 */
import { script, transcriptLines, waitFor } from './helpers.mjs'

const NAMES = `[...document.querySelectorAll('.wave-names .wave-name .leaf')].map((l) => l.textContent)`
const LABELS = `[...document.querySelectorAll('.wave-names .wave-divider')].map((d) => d.textContent)`
const PROMPT = `document.querySelector('.transcript-input .prompt').textContent`

const RUN_DO = [
  '# compile, simulate and look at the counter',
  'onerror {resume}',
  'vlib work',
  '',
  'vcom',
  'vsim counter_tb',
  'run 200 ns',
  'add wave -divider \\',
  '  "From the script"',
  'examine /counter_tb/count',
  'examine -radix hex -time 100 ns count clk',
  'frobnicate now',
  'examine nope',
  'do inner.do',
  'echo script done'
]
// runs itself: stops when 8 scripts are running inside one another
const INNER_DO = ['echo inner', 'do inner.do']
const VIEW_DO = ['run 200 ns', 'wave zoom full', 'wave zoom range 0 ns 100 ns', 'echo view done']

export default {
  name: 'do-script',
  cmds: [],
  js: script(`
    const submit = (input, text) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.form.requestSubmit()
    }
    const command = (text) => submit(document.querySelector('.bottom form input'), text)
    const until = (test, timeoutMs = 30000) =>
      new Promise((resolve, reject) => {
        const t0 = Date.now()
        const poll = () => {
          const v = test()
          if (v) resolve(v)
          else if (Date.now() - t0 > timeoutMs) reject(new Error('timeout waiting for ' + test))
          else setTimeout(poll, 50)
        }
        poll()
      })
    const transcript = () => ${transcriptLines()}
    const line = (text) => transcript().find((l) => l.includes(text))

    await ${waitFor('.bottom form input')}
    const opened = await until(() => line('Project opened: '))
    const dir = /Project opened: (.*) \\(\\d+ VHDL/.exec(opened)[1]
    await window.api.writeFile(dir + '/run.do', ${JSON.stringify(RUN_DO)}.join('\\n'))
    await window.api.writeFile(dir + '/inner.do', ${JSON.stringify(INNER_DO)}.join('\\n'))
    await window.api.writeFile(dir + '/view.do', ${JSON.stringify(VIEW_DO)}.join('\\n'))
    const promptBefore = ${PROMPT}

    command('do run.do')
    await until(() => line('# script done'), 60000)
    const ran = transcript()
    const afterRun = { prompt: ${PROMPT}, names: ${NAMES}, labels: ${LABELS}, now: document.querySelector('.now').textContent }

    // end the simulation: no waveform, time 0, the ModelSim prompt again
    command('quit -sim')
    await until(() => ${PROMPT} === 'ModelSim>')
    await until(() => document.querySelector('.wave .empty'))
    const afterQuit = { now: document.querySelector('.now').textContent, simTab: document.querySelectorAll('.side-tab')[2].disabled }

    // a second script: the wave list saved before comes back with the new run
    command('do view.do')
    await until(() => line('# view done'), 60000)
    await until(() => document.querySelectorAll('.wave-names .wave-name').length)
    const afterView = { prompt: ${PROMPT}, names: ${NAMES}, labels: ${LABELS}, errors: transcript().slice(ran.length).filter((l) => l.includes('Error')) }

    // commands typed by hand report without file and line
    command('examine')
    await until(() => line('Usage: examine'))
    command('do nothing.do')
    await until(() => line('ENOENT'))
    await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)))

    return { promptBefore, ran, afterRun, afterQuit, afterView, usage: line('Usage: examine') }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    const at = (part) => r.ran.findIndex((l) => l.includes(part))
    const inOrder = (...parts) => parts.every((p, i) => at(p) >= 0 && (i === 0 || at(parts[i - 1]) < at(p)))
    const value = (part) => r.ran[at(part)] ?? ''
    const checks = {
      promptBefore: r.promptBefore === 'ModelSim>',
      // each command is shown, in the order of the file, and its output comes before the next one
      order: inOrder(
        '> do run.do',
        '> vcom',
        '> vsim counter_tb',
        '> run 200 ns',
        '> add wave -divider ',
        '> examine /counter_tb/count',
        '/counter_tb/count = ',
        '> examine -radix hex -time 100 ns count clk',
        '@ 100 ns',
        '> frobnicate now',
        'run.do(12)',
        '> examine nope',
        'run.do(13)',
        '> do inner.do',
        '# inner',
        'inner.do(2)',
        '> echo script done',
        '# script done'
      ),
      skipped: !r.ran.some((l) => /> (onerror|vlib)/.test(l)),
      // the value at the end of the 200 ns run, and at 100 ns in hex next to a single bit
      examineEnd: /\/counter_tb\/count = \d+ @ 200 ns$/.test(value('/counter_tb/count = ')),
      examineTime: r.ran.filter((l) => /^# \/counter_tb\/(count = [0-9A-F]+|clk = [01]) @ 100 ns$/.test(l)).length === 2,
      unknown: value('run.do(12)') === '# ** Error: run.do(12): Unknown command "frobnicate". Type "help".',
      missing: value('run.do(13)') === '# ** Error: run.do(13): examine: no signal matches nope.',
      nested: r.ran.filter((l) => l === '# inner').length === 7 && r.ran.filter((l) => l.includes('inner.do(2): do inner.do: more than 8 scripts')).length === 1,
      errors: r.ran.filter((l) => l.includes('** Error')).length === 3,
      simulated: r.afterRun.prompt === 'VSIM>' && r.afterRun.now === 'Now: 200 ns' && r.afterRun.names.includes('count'),
      divider: r.afterRun.labels.join() === 'From the script',
      quit: r.afterQuit.now === 'Now: 0 ns' && r.afterQuit.simTab === true,
      // the wave list (signals and the divider) was kept across quit -sim
      again: r.afterView.prompt === 'VSIM>' && r.afterView.names.join() === r.afterRun.names.join() && r.afterView.labels.join() === 'From the script',
      zoom: r.afterView.errors.length === 0,
      byHand: r.usage.startsWith('# Usage: examine')
    }
    const failed = Object.keys(checks).filter((k) => !checks[k])
    if (failed.length) console.error('do-script failed checks:', failed.join(', '), '\n', text)
    return !failed.length
  }
}
