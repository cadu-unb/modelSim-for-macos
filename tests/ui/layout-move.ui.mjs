/**
 * Moving a panel. With a file selected, a wave loaded and text being typed in the command field,
 * `Move to Right` in the menu of the Transcript header takes the panel to the right region (the
 * bottom region disappears). The command field is the same element, with its text and the
 * keyboard focus; the selected file and the wave are as before; a command typed afterwards
 * (`help`) still shows in the Transcript. The dividers are dragged too: the one between the left
 * region and the center changes the saved width of the region, the one between the two panels now
 * on the right takes from one what it gives the other. Ends with the Transcript on the right, for
 * the screenshot.
 */
import { drag, script, transcriptLines, waitFor, waitUntil } from './helpers.mjs'

const KEY = 'vhdlsim.layout.v1'
const INPUT = `document.querySelector('.bottom form input')`
const WAVES = `[...document.querySelectorAll('.wave-names .wave-name')].map((w) => w.title.split(' ')[0])`
const SELECTED_FILE = `document.querySelector('.panel-project .project .file.sel .fname')?.textContent.trim()`
const REGION_OF_TRANSCRIPT = `['left', 'right', 'bottom'].find((r) => document.querySelector('.region-' + r + ' .panel-transcript'))`

export default {
  name: 'layout-move',
  cmds: [],
  js: script(`
    const type = (text) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(${INPUT}, text)
      ${INPUT}.dispatchEvent(new Event('input', { bubbles: true }))
    }
    const byText = (selector, text) => [...document.querySelectorAll(selector)].find((el) => el.textContent.trim() === text)
    const viewMenu = (label) => {
      byText('.menu-title', 'View').click()
      byText('.menu-item > span:first-child', label).click()
    }

    await ${waitFor('.panel-project .project .file')}
    // whatever arrangement an earlier run left saved, start from the default one
    viewMenu('Reset Layout')
    await ${waitFor('.region-bottom .panel-transcript')}
    const regionBefore = ${REGION_OF_TRANSCRIPT}

    // the divider of the left region is 4 px wide: 20 widths to the right are 80 px
    const leftBefore = document.querySelector('.region-left').offsetWidth
    await ${drag('.region-left + .resizer', [0.5, 0.5], [20.5, 0.5])}
    const leftAfter = document.querySelector('.region-left').offsetWidth
    const leftSaved = await ${waitUntil(`JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).sizes.left`)}

    // a wave loaded, then a file selected (its editor tab is the active one)
    type('run -all')
    ${INPUT}.form.requestSubmit()
    await ${waitFor('.wave-names .wave-name', 60000)}
    const wavesBefore = ${WAVES}
    byText('.side-tab', 'Project').click()
    await ${waitFor('.panel-project .project .file')}
    byText('.panel-project .project .file .fname', 'counter_tb.vhd').click()
    await ${waitUntil(SELECTED_FILE)}
    const fileBefore = ${SELECTED_FILE}

    // text being typed, with the keyboard focus in the command field
    type('hel')
    ${INPUT}.focus()
    const inputBefore = ${INPUT}
    const focusBefore = document.activeElement === inputBefore

    document.querySelector('.panel-transcript .panel-menu-btn').click()
    await ${waitFor('.panel-menu')}
    const menu = [...document.querySelectorAll('.panel-menu .ctx-item')].map((i) => i.textContent.trim())
    byText('.panel-menu .ctx-item', 'Move to Right').click()
    await ${waitFor('.region-right .panel-transcript')}

    const regionAfter = ${REGION_OF_TRANSCRIPT}
    const bottomGone = !document.querySelector('.region-bottom')
    const order = [...document.querySelectorAll('.region-right .panel')].map((p) => [...p.classList].find((c) => c.startsWith('panel-')))
    const splits = document.querySelectorAll('.region-right > .panel-split').length
    const sameInput = ${INPUT} === inputBefore
    const textKept = ${INPUT}.value
    const focusKept = document.activeElement === ${INPUT}
    const fileAfter = ${SELECTED_FILE}
    const saved = await ${waitUntil(`JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).panels.transcript.region === 'right'`)}

    // the divider between the two panels of the right region, 80 px up
    const slots = () => [...document.querySelectorAll('.region-right > .panel-slot')].map((s) => s.offsetHeight)
    const slotsBefore = slots()
    await ${drag('.region-right > .panel-split', [0.5, 0.5], [0.5, -19.5])}
    const slotsAfter = slots()

    // a command typed after the move
    const linesBefore = ${transcriptLines()}.length
    type('help')
    ${INPUT}.form.requestSubmit()
    await ${waitUntil(`${transcriptLines()}.length > linesBefore + 1`)}
    const helpShown = ${transcriptLines()}.slice(linesBefore)[0].endsWith(' help')
    const helpLines = ${transcriptLines()}.length - linesBefore

    // the wave is still loaded
    document.querySelector('.wave-tab').click()
    await ${waitFor('.wave-names .wave-name')}
    const wavesAfter = ${WAVES}

    // the next scripts start from the default arrangement; the page keeps the moved one for the screenshot
    localStorage.removeItem(${JSON.stringify(KEY)})
    return { leftBefore, leftAfter, leftSaved, slotsBefore, slotsAfter, regionBefore, regionAfter, bottomGone, order, splits, menu, focusBefore, sameInput, textKept, focusKept, fileBefore, fileAfter, saved, helpShown, helpLines, wavesBefore, wavesAfter }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    return (
      r.leftBefore === 260 &&
      r.leftAfter === 340 &&
      r.leftSaved === 340 &&
      r.slotsBefore.length === 2 &&
      r.slotsAfter[0] === r.slotsBefore[0] - 80 &&
      r.slotsAfter[1] === r.slotsBefore[1] + 80 &&
      r.regionBefore === 'bottom' &&
      r.regionAfter === 'right' &&
      r.bottomGone &&
      r.order.join() === 'panel-objects,panel-transcript' &&
      r.splits === 1 &&
      r.menu.join() === 'Move to Left,Move to Right,Move to Bottom,Hide' &&
      r.focusBefore &&
      r.sameInput &&
      r.textKept === 'hel' &&
      r.focusKept &&
      r.fileBefore === 'counter_tb.vhd' &&
      r.fileAfter === 'counter_tb.vhd' &&
      r.saved === true &&
      r.helpShown &&
      r.helpLines > 2 &&
      r.wavesBefore.length > 0 &&
      r.wavesAfter.join() === r.wavesBefore.join()
    )
  }
}
