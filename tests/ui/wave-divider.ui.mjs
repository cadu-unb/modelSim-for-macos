/**
 * Dividers in the wave window: `add wave -divider` appends one that spans the name and value
 * columns; a signal's menu inserts one above it; a divider's menu has only Rename… and Remove;
 * Delete removes the selected divider. The signals stay as they were.
 */
import { script, waitFor, waitUntil } from './helpers.mjs'

const LABELS = `[...document.querySelectorAll('.wave-names .wave-divider')].map((d) => d.textContent)`
const SIGNALS = `document.querySelectorAll('.wave-names .wave-name').length`

export default {
  name: 'wave-divider',
  js: script(`
    // type into a React-controlled input and submit its form
    const submit = (input, text) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.form.requestSubmit()
    }
    const mouse = (el, type) => {
      const r = el.getBoundingClientRect()
      el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: r.left + 10, clientY: r.top + r.height / 2 }))
    }
    const menuItems = () => [...document.querySelectorAll('.ctx .ctx-item')]
    const menuItem = (text) => menuItems().find((i) => i.textContent === text)
    const row = (n) => document.querySelector('.wave-names').children[n]

    await ${waitFor('.wave-names .wave-name', 60000)}
    const signals = ${SIGNALS}

    submit(document.querySelector('.bottom form input'), 'add wave -divider "Clock and reset"')
    const added = await ${waitFor('.wave-names .wave-divider')}
    const afterCommand = ${LABELS}
    const columns = document.querySelector('.wave-names').offsetWidth + document.querySelector('.wave-values').offsetWidth
    const spansColumns = Math.abs(added.offsetWidth - columns) <= 1

    mouse(row(0), 'contextmenu')
    mouse(await ${waitUntil(`[...document.querySelectorAll('.ctx .ctx-item')].find((i) => i.textContent === 'Insert Divider…')`)}, 'click')
    submit(await ${waitFor('.modal input')}, 'Inputs')
    await ${waitUntil(`${LABELS}.length === 2`)}
    const afterInsert = ${LABELS}
    const insertedOnTop = row(0).classList.contains('wave-divider')

    mouse(row(0), 'contextmenu')
    await ${waitUntil(`document.querySelectorAll('.ctx .ctx-item').length === 2`)}
    const dividerMenu = menuItems().map((i) => i.textContent)
    mouse(menuItem('Rename…'), 'click')
    submit(await ${waitFor('.modal input')}, 'Clocks')
    await ${waitUntil(`${LABELS}[0] === 'Clocks'`)}

    const last = [...document.querySelectorAll('.wave-names .wave-divider')].pop()
    mouse(last, 'mousedown')
    // the key handler reads the selection of the last render: wait for it
    await ${waitUntil(`document.querySelector('.wave-names').lastElementChild.classList.contains('sel')`)}
    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }))
    await ${waitUntil(`${LABELS}.length === 1`)}

    return { afterCommand, spansColumns, afterInsert, insertedOnTop, dividerMenu, afterDelete: ${LABELS}, signalsKept: ${SIGNALS} === signals }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    return (
      r.afterCommand.join() === 'Clock and reset' &&
      r.spansColumns &&
      r.afterInsert.join() === 'Inputs,Clock and reset' &&
      r.insertedOnTop &&
      r.dividerMenu.join() === 'Rename…,Remove' &&
      r.afterDelete.join() === 'Clocks' &&
      r.signalsKept
    )
  }
}
