/**
 * Simulate → Start Simulation…: on a project not compiled in this session the dialog warns that the
 * library is empty (or out of date, when the copied example brings a library from an earlier run)
 * and its Compile button fills the list. It then shows the `work` library, the entity
 * `counter_tb` (the current top, selected) with the architecture `sim`, and the fixed resolution.
 * OK with the unit `us` writes a `vsim` command, shows the architecture in the status bar and makes
 * `run 2` advance to 2 us. The toolbar button opens the dialog again, with the choice kept.
 * Ends with the dialog open, for the screenshot.
 */
import { script, transcriptLines, waitFor, waitUntil } from './helpers.mjs'

const UNITS = `[...document.querySelectorAll('.start-sim .start-sim-units .lib-item')].map((u) => [...u.classList].filter((c) => c !== 'lib-item').join('+') + ':' + u.querySelector('.fname').textContent)`
const WARNING = `(document.querySelector('.start-sim .start-sim-warning span')?.textContent ?? null)`
const LINES = transcriptLines()

export default {
  name: 'start-simulation',
  cmds: [],
  js: script(`
    const submit = (text) => {
      const input = document.querySelector('.bottom form input')
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.form.requestSubmit()
    }
    const dialogState = () => ({
      libraries: [...document.querySelectorAll('.start-sim .start-sim-library .lib-root')].map((l) => l.textContent),
      where: document.querySelector('.start-sim .start-sim-where').textContent,
      units: ${UNITS},
      warning: ${WARNING},
      resolution: document.querySelector('.start-sim .start-sim-resolution').textContent,
      resolutionHint: document.querySelector('.start-sim .start-sim-resolution').title,
      unit: document.querySelector('.start-sim select').value,
      unitChoices: [...document.querySelectorAll('.start-sim select option')].map((o) => o.value),
      buttons: [...document.querySelectorAll('.start-sim .modal-actions button')].map((b) => b.textContent.trim()),
      okDisabled: document.querySelector('.start-sim button[type=submit]').disabled
    })

    await ${waitFor('.panel-project .project .file')}
    await ${waitFor('.menubar .menu-title')}
    const title = [...document.querySelectorAll('.menubar .menu-title')].find((t) => t.textContent === 'Simulate')
    title.click()
    await ${waitFor('.menu-popup .menu-item')}
    const menu = [...document.querySelectorAll('.menu-popup .menu-item')].map((i) => i.firstChild.textContent)
    document.querySelectorAll('.menu-popup .menu-item')[0].click()
    await ${waitFor('.start-sim')}

    // nothing compiled in this session: the dialog warns and offers to compile
    await ${waitUntil(WARNING)}
    const before = dialogState()
    document.querySelector('.start-sim .start-sim-warning button').click()
    await ${waitUntil(`${UNITS}.length > 0 && !${WARNING}`, 60000)}
    const listed = dialogState()

    // choose us and confirm
    const select = document.querySelector('.start-sim select')
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(select, 'us')
    select.dispatchEvent(new Event('change', { bubbles: true }))
    await ${waitUntil(`document.querySelector('.start-sim select').value === 'us'`)}
    document.querySelector('.start-sim form, form.start-sim').requestSubmit()
    await ${waitUntil(`!document.querySelector('.start-sim')`)}
    await ${waitUntil(`${LINES}.some((l) => l.includes('Top-level set to counter_tb(sim)'))`)}
    const afterOk = {
      command: ${LINES}.find((l) => l.includes('vsim -t')),
      info: ${LINES}.find((l) => l.includes('Top-level set to')),
      status: [...document.querySelectorAll('.statusbar span')].map((s) => s.textContent).find((t) => t.startsWith('Top:')),
      now: document.querySelector('.now').textContent
    }

    // a time without unit is now in us
    submit('run 2')
    await ${waitUntil(`document.querySelector('.now').textContent !== 'Now: 0 ns' && document.querySelectorAll('.wave-names .wave-name').length`, 60000)}
    const now = document.querySelector('.now').textContent
    const vsim = ${LINES}.filter((l) => l.includes('vsim work.'))

    // the toolbar button opens the same dialog, with what was chosen
    await ${waitUntil(`![...document.querySelectorAll('.toolbar button')].find((b) => b.textContent.trim() === 'Simulate…').disabled`)}
    void [...document.querySelectorAll('.toolbar button')].find((b) => b.textContent.trim() === 'Simulate…').click()
    await ${waitFor('.start-sim')}
    await ${waitUntil(`${UNITS}.length > 0`)}
    const again = dialogState()
    await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)))
    return { menu, before, listed, afterOk, now, vsim, again }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    const tree = 'entity:counter,architecture:rtl,entity+sel:counter_tb,architecture+sel:sim'
    const checks = {
      menu: r.menu[0] === 'Start Simulation…',
      // an empty library has nothing to choose, so OK is disabled; one from an earlier run is listed but flagged
      before: r.before.units.length
        ? r.before.warning.startsWith('The work library is out of date.')
        : r.before.warning.startsWith('The work library is empty.') && r.before.okDisabled,
      library: r.listed.libraries.join() === 'work' && r.listed.where.includes('/.vhdlsim/work-08') && r.listed.where.includes('VHDL-2008'),
      units: r.listed.units.join() === tree && r.listed.warning === null && !r.listed.okDisabled,
      resolution: r.listed.resolution === '1 fs (fixed by this GHDL build)' && r.listed.resolutionHint.includes('does not allow another resolution'),
      unit: r.listed.unit === 'ns' && r.listed.unitChoices.join() === 'fs,ps,ns,us,ms',
      buttons: r.listed.buttons.join() === 'Cancel,OK',
      command: r.afterOk.command.endsWith('> vsim -t us work.counter_tb(sim)') && r.afterOk.info.includes('Default time unit: us.'),
      status: r.afterOk.status === 'Top: counter_tb(sim)',
      notRun: r.afterOk.now === 'Now: 0 ns',
      run: r.now === 'Now: 2 us',
      architecture: r.vsim.some((l) => l.includes('vsim work.counter_tb(sim)')),
      again: r.again.unit === 'us' && r.again.units.join() === tree && r.again.warning === null
    }
    const failed = Object.keys(checks).filter((k) => !checks[k])
    if (failed.length) console.error('start-simulation failed checks:', failed.join(', '), '\n', text)
    return !failed.length
  }
}
