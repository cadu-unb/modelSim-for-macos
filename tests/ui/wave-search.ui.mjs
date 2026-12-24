/**
 * Search bar of the wave window: Ctrl+F opens it and Esc closes it; the Find button opens it
 * again; Signal mode selects the row by name and says `Not found` for a name that does not exist;
 * Edge mode walks the active cursor over the edges of the active signal (any, rising, falling);
 * Value mode finds the same instant for `16#A`, `1010` and `x"A"`, and the view follows a cursor
 * taken outside it; a value that does not occur again shows `Not found` and leaves the cursor
 * where it was. Ends zoomed in, with the bar showing `Not found`, for the screenshot.
 */
import { script, waitFor } from './helpers.mjs'

export default {
  name: 'wave-search',
  js: script(`
    await ${waitFor('.wave-names .wave-name', 60000)}
    await ${waitFor('.wave-cursors')}
    const wave = document.querySelector('.wave')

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
    const frames = async (n) => {
      for (let i = 0; i < n; i++) await new Promise((f) => requestAnimationFrame(f))
    }
    const bar = () => document.querySelector('.wave-search')
    const status = () => bar().querySelector('.status').textContent
    const readout = () => document.querySelector('.wave-toolbar .cur.active').textContent
    const cursorRows = () => [...document.querySelectorAll('.cursor-row')]
    const names = () => [...document.querySelector('.wave-names').children]
    const activeName = () => names().find((n) => n.classList.contains('anchor'))?.querySelector('.leaf')?.textContent
    // text of the value column on the row of the signal called 'leaf'
    const valueOf = (leaf) => {
      const i = names().findIndex((n) => n.querySelector('.leaf')?.textContent === leaf)
      return document.querySelector('.wave-values').children[i].textContent
    }
    const setField = async (el, text) => {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, text)
      el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
      await frames(2)
    }
    const mode = async (id) => {
      bar().querySelector('.mode[data-mode="' + id + '"]').click()
      await until('the mode ' + id, () => bar().querySelector('.mode.on').dataset.mode === id)
    }
    // look for the signal called 'leaf' and wait for its row to become the active one
    const pick = async (leaf) => {
      await mode('signal')
      await setField(bar().querySelector('input'), leaf)
      await until('the row of ' + leaf, () => activeName() === leaf)
    }
    // press Previous or Next and wait for the readout of the active cursor to change
    const step = async (button) => {
      const before = readout()
      bar().querySelector(button).click()
      await until('the cursor to move', () => readout() !== before)
      return readout()
    }

    // Ctrl+F with the focus on the wave window opens the bar; Esc on its field closes it
    wave.focus()
    wave.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true }))
    const input = await ${waitFor('.wave-search input')}
    const opened = { modes: [...bar().querySelectorAll('.mode')].map((b) => b.textContent), focused: document.activeElement === input }
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await until('the bar to close', () => !bar())
    const closed = { focusBack: document.activeElement === wave }

    document.querySelector('.wave-toolbar .find').click()
    await ${waitFor('.wave-search input')}

    // Signal mode
    await pick('count')
    const byName = activeName()
    await setField(bar().querySelector('input'), 'no_such_signal')
    await until('Not found for the name', () => status() === 'Not found')
    const nameMiss = { status: status(), active: activeName() }

    // Edge mode on clk: there is no cursor yet, so the first Next creates it at the first change
    await pick('clk')
    await mode('edge')
    const edges = [await step('.next'), await step('.next')]
    await setField(bar().querySelector('select'), 'rising')
    edges.push(await step('.next'), await step('.prev'))
    await setField(bar().querySelector('select'), 'falling')
    edges.push(await step('.next'))

    // Value mode on count, zoomed in so that the results fall outside the view
    await pick('count')
    for (let i = 0; i < 6; i++) document.querySelector('.wave-toolbar button[title^="Zoom in"]').click()
    await frames(3)
    await mode('value')
    await setField(bar().querySelector('input'), '16#A')
    const first = await step('.next')
    const firstValue = valueOf('count')
    // a new cursor is created at the middle of the view: it tells where the view went
    document.querySelector('.cursor-add').click()
    await until('the cursor at the middle', () => cursorRows().length === 2)
    const middle = cursorRows().find((r) => r.classList.contains('active')).querySelector('.time').textContent
    cursorRows().find((r) => r.classList.contains('active')).querySelector('.remove').click()
    await until('the removal', () => cursorRows().length === 1 && readout() === first)

    await setField(bar().querySelector('input'), '1010')
    const second = await step('.next')
    const secondValue = valueOf('count')
    await setField(bar().querySelector('input'), 'x"A"')
    const back = await step('.prev')

    // rst is 1 only at the start: from here there is no next 1
    await pick('rst')
    await mode('value')
    await setField(bar().querySelector('input'), '1')
    const beforeMiss = readout()
    bar().querySelector('.next').click()
    await until('Not found for the value', () => status() === 'Not found')
    await frames(3)
    const valueMiss = { status: status(), kept: readout() === beforeMiss }

    return { opened, closed, byName, nameMiss, edges, first, firstValue, middle, second, secondValue, back, valueMiss }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    // 'Cursor 1: 1.5 us' or '135 ns' as a number of ns
    const ns = (s) => {
      const m = /([\d.]+) (fs|ps|ns|us|ms|s)$/.exec(s)
      return m ? Number(m[1]) * { fs: 1e-6, ps: 1e-3, ns: 1, us: 1e3, ms: 1e6, s: 1e9 }[m[2]] : NaN
    }
    return (
      r.opened.modes.join() === 'Signal,Value,Edge' && r.opened.focused &&
      r.closed.focusBack &&
      r.byName === 'count' &&
      r.nameMiss.status === 'Not found' && r.nameMiss.active === 'count' &&
      // clk of the example has a period of 10 ns, starting at 0
      r.edges.join() === 'Cursor 1: 0 ns,Cursor 1: 5 ns,Cursor 1: 15 ns,Cursor 1: 5 ns,Cursor 1: 10 ns' &&
      r.firstValue === '00001010' && r.secondValue === '00001010' &&
      // the view was centred on the result
      Math.abs(ns(r.middle) - ns(r.first)) <= 1 &&
      ns(r.second) > ns(r.first) && r.back === r.first &&
      r.valueMiss.status === 'Not found' && r.valueMiss.kept
    )
  }
}
