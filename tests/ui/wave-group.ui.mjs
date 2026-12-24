/**
 * Groups in the wave window: `add wave -group` gathers signals under a header with name and
 * count; the arrow and Enter close and open it; Group… in the menu of a multiple selection makes
 * another one; the header's menu has Rename…, Ungroup and Remove Group; dragging a signal onto a
 * row of an open group moves it in, and onto a top-level row moves it out.
 * Ends with one open group and one closed, for the screenshot.
 */
import { script, waitFor, waitUntil } from './helpers.mjs'

const NAMES = `[...document.querySelectorAll('.wave-names .wave-name .leaf')].map((l) => l.textContent)`
const INSIDE = `[...document.querySelectorAll('.wave-names .wave-name.in-group .leaf')].map((l) => l.textContent)`
const HEADERS = `[...document.querySelectorAll('.wave-names .wave-group')].map((g) => g.querySelector('.name').textContent + g.querySelector('.count').textContent)`

export default {
  name: 'wave-group',
  js: script(`
    // type into a React-controlled input and submit its form
    const submit = (input, text) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.form.requestSubmit()
    }
    const mouse = (el, type, mods = {}) => {
      const r = el.getBoundingClientRect()
      el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: r.left + 40, clientY: r.top + r.height / 2, ...mods }))
    }
    const press = (el, mods) => {
      for (const type of ['mousedown', 'mouseup', 'click']) mouse(el, type, mods)
    }
    const command = (text) => submit(document.querySelector('.bottom form input'), text)
    const header = (name) => [...document.querySelectorAll('.wave-names .wave-group')].find((g) => g.querySelector('.name').textContent === name)
    const nameRow = (leaf) => [...document.querySelectorAll('.wave-names .wave-name')].find((r) => r.querySelector('.leaf').textContent === leaf)
    const menuItem = (text) => [...document.querySelectorAll('.ctx .ctx-item')].find((i) => i.textContent === text)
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
    const dragOnto = (from, to) => {
      from.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }))
      to.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true }))
    }

    await ${waitFor('.wave-names .wave-name', 60000)}
    const names = ${NAMES}
    const [s0, s1, s2, s3, s4] = names

    // the command creates the group at the end of the list and moves the two signals into it
    command('add wave -group Control ' + s0 + ' ' + s1)
    await ${waitFor('.wave-names .wave-group')}
    const afterCommand = { headers: ${HEADERS}, inside: ${INSIDE}, names: ${NAMES} }
    const columns = document.querySelector('.wave-names').offsetWidth + document.querySelector('.wave-values').offsetWidth
    const spansColumns = Math.abs(header('Control').offsetWidth - columns) <= 1
    const lastChild = document.querySelector('.wave-names').lastElementChild
    const indented = parseFloat(getComputedStyle(lastChild).paddingLeft) > parseFloat(getComputedStyle(nameRow(s2)).paddingLeft)

    // same name: the group grows
    command('add wave -group Control ' + s2)
    await until(() => ${INSIDE}.length === 3)
    const afterSecondCommand = { headers: ${HEADERS}, inside: ${INSIDE} }

    // the arrow closes the group; Enter on the selected header opens it again
    press(header('Control').querySelector('.toggle'))
    await until(() => ${INSIDE}.length === 0)
    const closed = { headers: ${HEADERS}, names: ${NAMES} }
    press(header('Control'))
    await until(() => header('Control').classList.contains('sel'))
    document.querySelector('.wave').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await until(() => ${INSIDE}.length === 3)

    // two top-level signals selected: Group… asks for a name and puts the group where the first was
    press(nameRow(s3))
    await until(() => nameRow(s3).classList.contains('sel'))
    press(nameRow(s4), { ctrlKey: true })
    await until(() => nameRow(s4).classList.contains('sel'))
    mouse(nameRow(s4), 'contextmenu', { button: 2 })
    mouse(await until(() => menuItem('Group…')), 'click')
    submit(await ${waitFor('.modal input')}, 'Data')
    await until(() => ${HEADERS}.length === 2)
    const afterGroup = { headers: ${HEADERS}, names: ${NAMES}, firstRowIsData: document.querySelector('.wave-names').firstElementChild === header('Data') }

    // menu of a header
    mouse(header('Data'), 'contextmenu', { button: 2 })
    await until(() => menuItem('Ungroup'))
    const groupMenu = [...document.querySelectorAll('.ctx .ctx-item')].map((i) => i.textContent)
    mouse(menuItem('Rename…'), 'click')
    submit(await ${waitFor('.modal input')}, 'Outputs')
    await until(() => header('Outputs'))
    const afterRename = ${HEADERS}

    // drag a signal out of Outputs onto a row of Control: it changes group; then back to the top level
    dragOnto(nameRow(s4), nameRow(s0))
    await until(() => ${HEADERS}.join() === 'Outputs(1),Control(4)')
    const draggedIn = ${INSIDE}
    dragOnto(nameRow(s4), header('Outputs'))
    await until(() => ${HEADERS}.join() === 'Outputs(1),Control(3)')
    const draggedOut = { names: ${NAMES}, inside: ${INSIDE} }

    // dragging the header takes the whole group: Outputs goes after Control's header
    dragOnto(header('Outputs'), header('Control'))
    await until(() => ${HEADERS}.join() === 'Control(3),Outputs(1)')
    const groupMoved = ${NAMES}

    // Ungroup keeps the signal; Remove Group takes the signals with it
    mouse(header('Outputs'), 'contextmenu', { button: 2 })
    mouse(await until(() => menuItem('Ungroup')), 'click')
    await until(() => ${HEADERS}.length === 1)
    const afterUngroup = { names: ${NAMES}, inside: ${INSIDE} }
    command('add wave -group Gone ' + s3)
    await until(() => header('Gone'))
    mouse(header('Gone'), 'contextmenu', { button: 2 })
    mouse(await until(() => menuItem('Remove Group')), 'click')
    await until(() => ${HEADERS}.length === 1)
    const afterRemoveGroup = ${NAMES}

    // left for the screenshot: Control open, a second group closed
    command('add wave -group Closed ' + s4)
    await until(() => header('Closed'))
    press(header('Closed').querySelector('.toggle'))
    await until(() => header('Closed').querySelector('.toggle').textContent === '▸')
    await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)))

    return {
      names, afterCommand, spansColumns, indented, afterSecondCommand, closed, afterGroup, groupMenu, afterRename,
      draggedIn, draggedOut, groupMoved, afterUngroup, afterRemoveGroup, final: { headers: ${HEADERS}, names: ${NAMES} }
    }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    const [s0, s1, s2, s3, s4, ...rest] = r.names
    const same = (got, want) => got.join() === want.join()
    const checks = {
      enoughSignals: r.names.length >= 5,
      command: same(r.afterCommand.headers, ['Control(2)']) && same(r.afterCommand.inside, [s0, s1]) && same(r.afterCommand.names, [s2, s3, s4, ...rest, s0, s1]),
      spansColumns: r.spansColumns,
      indented: r.indented,
      secondCommand: same(r.afterSecondCommand.headers, ['Control(3)']) && same(r.afterSecondCommand.inside, [s0, s1, s2]),
      closed: same(r.closed.headers, ['Control(3)']) && same(r.closed.names, [s3, s4, ...rest]),
      group: same(r.afterGroup.headers, ['Data(2)', 'Control(3)']) && same(r.afterGroup.names, [s3, s4, ...rest, s0, s1, s2]) && r.afterGroup.firstRowIsData,
      groupMenu: same(r.groupMenu, ['Rename…', 'Ungroup', 'Remove Group']),
      rename: same(r.afterRename, ['Outputs(2)', 'Control(3)']),
      draggedIn: same(r.draggedIn, [s3, s0, s4, s1, s2]),
      draggedOut: same(r.draggedOut.names, [s4, s3, ...rest, s0, s1, s2]) && same(r.draggedOut.inside, [s3, s0, s1, s2]),
      groupMoved: same(r.groupMoved, [s4, ...rest, s0, s1, s2, s3]),
      ungroup: same(r.afterUngroup.names, [s4, ...rest, s0, s1, s2, s3]) && same(r.afterUngroup.inside, [s0, s1, s2]),
      removeGroup: same(r.afterRemoveGroup, [s4, ...rest, s0, s1, s2]),
      final: same(r.final.headers, ['Control(3)', 'Closed(1)']) && same(r.final.names, [...rest, s0, s1, s2])
    }
    const failed = Object.keys(checks).filter((k) => !checks[k])
    if (failed.length) console.error('wave-group failed checks:', failed.join(', '), '\n', text)
    return !failed.length
  }
}
