/**
 * Multiple selection in the wave list: click, Ctrl+click, Shift+click, Ctrl+A and Shift+arrow pick
 * the rows; the context menu says how many they are; dragging one selected row moves them all,
 * in their order; Delete removes them all. Ends with two rows selected, for the screenshot.
 */
import { script, waitFor } from './helpers.mjs'

const NAMES = `[...document.querySelectorAll('.wave-names .wave-name .leaf')].map((l) => l.textContent)`
const SELECTED = `[...document.querySelector('.wave-names').children].flatMap((r, i) => (r.classList.contains('sel') ? [i] : []))`

export default {
  name: 'wave-multiselect',
  js: script(`
    const row = (n) => document.querySelector('.wave-names').children[n]
    const mouse = (el, type, mods = {}) => {
      const r = el.getBoundingClientRect()
      el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: r.left + 30, clientY: r.top + r.height / 2, ...mods }))
    }
    const press = (n, mods) => {
      mouse(row(n), 'mousedown', mods)
      mouse(row(n), 'mouseup', mods)
      mouse(row(n), 'click', mods)
    }
    const keyDown = (key, mods = {}) =>
      document.querySelector('.wave').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...mods }))
    // every handler reads the selection of the last render: wait for each step to show
    const selection = async (expected) => {
      const want = expected.join()
      await new Promise((resolve, reject) => {
        const t0 = Date.now()
        const poll = () => {
          if (${SELECTED}.join() === want) resolve()
          else if (Date.now() - t0 > 10000) reject(new Error('selection is ' + ${SELECTED}.join() + ', expected ' + want))
          else setTimeout(poll, 50)
        }
        poll()
      })
      return true
    }

    await ${waitFor('.wave-names .wave-name', 60000)}
    const names = ${NAMES}
    const last = names.length - 1

    press(0)
    const click = await selection([0])
    press(2, { ctrlKey: true })
    const ctrlAdds = await selection([0, 2])
    press(2, { ctrlKey: true })
    const ctrlRemoves = await selection([0])
    press(1)
    await selection([1])
    press(3, { shiftKey: true })
    const shiftDown = await selection([1, 2, 3])
    press(0, { shiftKey: true })
    const shiftUp = await selection([0, 1])
    keyDown('a', { ctrlKey: true })
    const selectAll = await selection(names.map((_, i) => i))
    press(1)
    await selection([1])
    keyDown('ArrowDown', { shiftKey: true })
    const shiftArrow = await selection([1, 2])
    keyDown('ArrowDown')
    const arrow = await selection([3])

    // the menu opened on a selected row keeps the selection and counts it
    press(0)
    await selection([0])
    press(2, { ctrlKey: true })
    await selection([0, 2])
    mouse(row(2), 'contextmenu', { button: 2 })
    const menuTitle = (await ${waitFor('.ctx .ctx-title')}).textContent
    const menuRemove = [...document.querySelectorAll('.ctx .ctx-item')].pop().textContent
    document.querySelector('.wave').click()
    const menuKeeps = await selection([0, 2])

    // drag row 0 (selected, as row 2) onto the last row: both go to the end, in their order
    row(0).dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }))
    row(last).dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true }))
    const movedStaySelected = await selection([last - 1, last])
    const afterMove = ${NAMES}

    keyDown('Delete')
    const deleteClears = await selection([])
    const afterDelete = ${NAMES}

    // left for the screenshot: two rows that are not neighbours
    press(0)
    await selection([0])
    press(2, { ctrlKey: true })
    await selection([0, 2])
    await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)))

    return {
      names, click, ctrlAdds, ctrlRemoves, shiftDown, shiftUp, selectAll, shiftArrow, arrow,
      menuTitle, menuRemove, menuKeeps, afterMove, movedStaySelected, afterDelete, deleteClears
    }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    const n = r.names
    const rest = n.filter((_, i) => i !== 0 && i !== 2)
    return (
      n.length >= 5 &&
      r.click && r.ctrlAdds && r.ctrlRemoves && r.shiftDown && r.shiftUp && r.selectAll && r.shiftArrow && r.arrow &&
      r.menuTitle === '2 items selected' &&
      r.menuRemove === 'Remove 2 items from wave (Del)' &&
      r.menuKeeps &&
      r.afterMove.join() === [...rest, n[0], n[2]].join() &&
      r.movedStaySelected &&
      r.afterDelete.join() === rest.join() &&
      r.deleteClears
    )
  }
}
