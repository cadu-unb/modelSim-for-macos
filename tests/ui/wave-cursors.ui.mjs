/**
 * Cursors of the wave window: a click on the ruler creates the first one and Shift+click the
 * second; `+` adds one at the middle, which becomes the active one; the panel lists them in time
 * order with the distance between neighbours; a locked cursor does not move; a click on the line
 * of a cursor makes it active and drags it; double-click renames; →  jumps to the next edge of the
 * active signal; the value column header names the active cursor. Ends with two cursors, one of
 * them locked, for the screenshot.
 */
import { drag, script, waitFor } from './helpers.mjs'

const RULER = '.wave-canvas-col .ruler'

export default {
  name: 'wave-cursors',
  js: script(`
    await ${waitFor('.wave-names .wave-name', 60000)}
    const ruler = await ${waitFor(RULER)}
    await ${waitFor('.wave-cursors')}

    // press and release the left button at the fraction 'fx' of the width of 'el'
    const clickAt = (el, fx, mods = {}) => {
      const r = el.getBoundingClientRect()
      const at = { bubbles: true, cancelable: true, button: 0, clientX: r.left + r.width * fx, clientY: r.top + r.height / 2, ...mods }
      el.dispatchEvent(new MouseEvent('mousedown', at))
      el.dispatchEvent(new MouseEvent('mouseup', at))
    }
    const cursors = () =>
      [...document.querySelectorAll('.cursor-row')].map((r) => ({
        name: r.querySelector('.name').textContent,
        time: r.querySelector('.time').textContent,
        active: r.classList.contains('active'),
        locked: r.classList.contains('locked')
      }))
    const cursor = (name) => cursors().find((c) => c.name === name)
    const rowOf = (name) => [...document.querySelectorAll('.cursor-row')].find((r) => r.querySelector('.name').textContent === name)
    const header = () => document.querySelector('.wave-head .value-head').textContent
    const readout = () => document.querySelector('.wave-toolbar .cur.active').textContent
    const frames = async (n) => {
      for (let i = 0; i < n; i++) await new Promise((f) => requestAnimationFrame(f))
    }
    const until = (what, test) =>
      new Promise((resolve, reject) => {
        const t0 = Date.now()
        const poll = () => {
          if (test()) resolve(true)
          else if (Date.now() - t0 > 10000) reject(new Error('timeout waiting for ' + what))
          else setTimeout(poll, 50)
        }
        poll()
      })

    const empty = { rows: cursors().length, header: header(), readout: readout() }

    clickAt(ruler, 0.3)
    await until('the first cursor', () => cursors().length === 1)
    const first = cursors()

    clickAt(ruler, 0.6, { shiftKey: true })
    await until('the second cursor', () => cursors().length === 2)
    const second = cursors()
    const delta = document.querySelector('.cursor-delta').textContent

    document.querySelector('.cursor-add').click()
    await until('the third cursor', () => cursors().length === 3)
    const third = cursors()
    const thirdHeader = header()

    rowOf('Cursor 3').querySelector('.lock').click()
    await until('the lock', () => cursor('Cursor 3').locked)
    clickAt(ruler, 0.8)
    await frames(3)
    const lockedKept = cursor('Cursor 3').time === third.find((c) => c.name === 'Cursor 3').time

    // on the line of Cursor 1: it becomes the active one and stays where it is
    clickAt(ruler, 0.3)
    await until('Cursor 1 active', () => cursor('Cursor 1').active)
    const picked = { header: header(), sameTime: cursor('Cursor 1').time === first[0].time, readout: readout() }
    await ${drag(RULER, [0.3, 0.5], [0.2, 0.5])}
    await until('Cursor 1 dragged', () => cursor('Cursor 1').time !== first[0].time)
    const dragged = cursors().map((c) => c.name)

    rowOf('Cursor 1').querySelector('.name').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }))
    const input = await ${waitFor('.cursor-row input.name')}
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Start')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await frames(2)
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await until('the new name', () => header() === 'Value @Start')

    // → takes the active cursor to the next edge of the active signal
    const names = [...document.querySelectorAll('.wave-names .wave-name')]
    const clk = names.find((n) => n.querySelector('.leaf').textContent === 'clk') ?? names[0]
    for (const type of ['mousedown', 'mouseup', 'click']) {
      const r = clk.getBoundingClientRect()
      clk.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: r.left + 30, clientY: r.top + r.height / 2 }))
    }
    await until('the active signal', () => clk.classList.contains('anchor'))
    const beforeKey = cursor('Start').time
    document.querySelector('.wave').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    await until('the jump to the next edge', () => cursor('Start').time !== beforeKey)

    rowOf('Cursor 2').querySelector('.remove').click()
    await until('the removal', () => cursors().length === 2)

    return { empty, first, second, delta, third, thirdHeader, lockedKept, picked, dragged, end: cursors(), endHeader: header() }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    const names = (list) => list.map((c) => c.name).join()
    const active = (list) => names(list.filter((c) => c.active))
    return (
      r.empty.rows === 0 && r.empty.header === 'Value' && r.empty.readout === '—' &&
      names(r.first) === 'Cursor 1' && active(r.first) === 'Cursor 1' &&
      // Shift+click places the second cursor and leaves the first one active
      names(r.second) === 'Cursor 1,Cursor 2' && active(r.second) === 'Cursor 1' &&
      r.delta.startsWith('Δ ') && r.delta.includes('MHz') &&
      // the panel is in time order: the cursor created at the middle sits between the other two
      names(r.third) === 'Cursor 1,Cursor 3,Cursor 2' && active(r.third) === 'Cursor 3' &&
      r.thirdHeader === 'Value @Cursor 3' &&
      r.lockedKept &&
      r.picked.header === 'Value @Cursor 1' && r.picked.sameTime && r.picked.readout.startsWith('Cursor 1: ') &&
      r.dragged.join() === 'Cursor 1,Cursor 3,Cursor 2' &&
      names(r.end) === 'Start,Cursor 3' && active(r.end) === 'Start' &&
      r.end[1].locked && !r.end[0].locked &&
      r.endHeader === 'Value @Start'
    )
  }
}
