/**
 * Display properties of the signals in the wave window: `add wave -radix -color` sets radix and
 * color of a signal; the Radix submenu changes how the value at the cursor is written (hex, ASCII,
 * octal); Color and Height, chosen with two rows selected, apply to both: their traces are painted
 * in the new color and their rows, twice as high, push the ones below in the list and on the canvas alike.
 * Ends with two tall magenta signals and a cyan bus in octal, for the screenshot.
 */
import { script, waitFor } from './helpers.mjs'

export default {
  name: 'wave-style',
  js: script(`
    const submit = (input, text) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.form.requestSubmit()
    }
    const command = (text) => submit(document.querySelector('.bottom form input'), text)
    const mouse = (el, type, mods = {}) => {
      const r = el.getBoundingClientRect()
      el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: r.left + 30, clientY: r.top + r.height / 2, ...mods }))
    }
    const press = (el, mods) => {
      for (const type of ['mousedown', 'mouseup', 'click']) mouse(el, type, mods)
    }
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
    const frames = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)))
    const nameRows = () => [...document.querySelectorAll('.wave-names .wave-name')]
    const nameRow = (leaf) => nameRows().find((r) => r.querySelector('.leaf').textContent === leaf)
    const valueOf = (leaf) => document.querySelector('.wave-values').children[[...document.querySelector('.wave-names').children].indexOf(nameRow(leaf))]
    const selected = () => nameRows().filter((r) => r.classList.contains('sel')).map((r) => r.querySelector('.leaf').textContent).join()

    // context menu of a row: open it, open one of its submenus, read the marked entry, choose an entry
    const openMenu = async (leaf) => {
      mouse(nameRow(leaf), 'contextmenu', { button: 2 })
      await until(() => document.querySelector('.ctx'))
    }
    const openSub = async (label) => {
      const entry = [...document.querySelectorAll('.ctx > .ctx-item.sub')].find((i) => i.firstChild.textContent === label)
      mouse(entry, 'click')
      await until(() => entry.querySelector('.ctx-sub'))
      return [...entry.querySelectorAll('.ctx-sub .ctx-item')]
    }
    const marked = () => document.querySelector('.ctx-sub .ctx-item.on')?.textContent ?? null
    const closeMenu = async () => {
      document.querySelector('.wave').click()
      await until(() => !document.querySelector('.ctx'))
    }
    const choose = async (label, text) => {
      const entries = await openSub(label)
      mouse(entries.find((i) => i.textContent === text), 'click')
      await until(() => !document.querySelector('.ctx'))
    }

    // top and height of a row of the list, in CSS pixels from the top of the list
    const band = (leaf) => {
      const list = document.querySelector('.wave-names').getBoundingClientRect()
      const r = nameRow(leaf).getBoundingClientRect()
      return { top: Math.round(r.top - list.top), height: Math.round(r.height) }
    }
    // how many magenta pixels the canvas has in the band of a row
    const magentaIn = (leaf) => {
      const canvas = document.querySelector('.wave-area canvas')
      const k = canvas.height / canvas.clientHeight
      const b = band(leaf)
      const px = canvas.getContext('2d').getImageData(0, Math.round(b.top * k), canvas.width, Math.round(b.height * k)).data
      let n = 0
      for (let i = 0; i < px.length; i += 4) if (px[i] > 90 && px[i + 2] > 90 && px[i + 1] < 0.6 * px[i] && Math.abs(px[i] - px[i + 2]) < 30) n++
      return n
    }

    await ${waitFor('.wave-names .wave-name', 60000)}
    const names = nameRows().map((r) => r.querySelector('.leaf').textContent)

    // a cursor, so that the Value column shows the bus
    const canvas = document.querySelector('.wave-area canvas')
    const box = canvas.getBoundingClientRect()
    canvas.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, clientX: box.left + box.width * 0.6, clientY: box.top + 5 }))
    window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    const bin = await until(() => valueOf('count').textContent)

    // the command gives radix and color to a signal that is already in the wave
    command('add wave -radix hex -color cyan count')
    const hex = await until(() => valueOf('count').textContent !== bin && valueOf('count').textContent)
    await openMenu('count')
    const radixEntries = (await openSub('Radix')).map((i) => i.textContent)
    const radixMarked = marked()
    const colorEntries = (await openSub('Color')).map((i) => i.textContent)
    const colorMarked = marked()
    const heightEntries = (await openSub('Height')).map((i) => i.textContent)
    const heightMarked = marked()
    await closeMenu()

    // the two new radixes, from the menu
    await openMenu('count')
    await choose('Radix', 'ASCII')
    const ascii = await until(() => valueOf('count').textContent !== hex && valueOf('count').textContent)
    await openMenu('count')
    await choose('Radix', 'Octal')
    const oct = await until(() => valueOf('count').textContent !== ascii && valueOf('count').textContent)

    // color and height of two selected signals at once
    await frames()
    const magentaBefore = magentaIn('clk') + magentaIn('rst')
    const before = Object.fromEntries(names.map((n) => [n, band(n)]))
    press(nameRow('clk'))
    await until(() => selected() === 'clk')
    press(nameRow('rst'), { ctrlKey: true })
    await until(() => selected().split(',').length === 2)
    await openMenu('rst')
    const menuTitle = document.querySelector('.ctx .ctx-title').textContent
    await choose('Color', 'Magenta')
    await openMenu('rst')
    await choose('Height', 'Tall')
    await until(() => band('rst').height === 48)
    await frames()
    const after = Object.fromEntries(names.map((n) => [n, band(n)]))
    const valueHeights = names.map((n) => Math.round(valueOf(n).getBoundingClientRect().height))
    const magenta = { clk: magentaIn('clk'), rst: magentaIn('rst'), en: magentaIn('en'), count: magentaIn('count') }
    await openMenu('clk')
    await openSub('Color')
    const clkColor = marked()
    await openSub('Height')
    const clkHeight = marked()
    await closeMenu()

    return {
      names, bin, hex, ascii, oct, radixEntries, radixMarked, colorEntries, colorMarked, heightEntries, heightMarked,
      menuTitle, magentaBefore, magenta, before, after, valueHeights, clkColor, clkHeight
    }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    // every row starts where the one above it ends; clk and rst are 48 px high, the others 24
    let top = 0
    const stacked = r.names.every((n) => {
      const ok = r.after[n].top === top && r.after[n].height === (n === 'clk' || n === 'rst' ? 48 : 24)
      top += r.after[n].height
      return ok
    })
    return (
      ['clk', 'rst', 'en', 'count'].every((n) => r.names.includes(n)) &&
      /^[01]{8}$/.test(r.bin) &&
      /^[0-9A-F]{1,2}$/.test(r.hex) &&
      parseInt(r.hex, 16) === parseInt(r.bin, 2) &&
      r.ascii.length === 1 &&
      /^[0-7]{1,3}$/.test(r.oct) &&
      parseInt(r.oct, 8) === parseInt(r.bin, 2) &&
      r.radixEntries.join() === 'Binary,Octal,Hexadecimal,Unsigned,Signed (decimal),ASCII' &&
      r.radixMarked === 'Hexadecimal' &&
      r.colorEntries.join() === 'Green,Yellow,Cyan,Magenta,Orange,Blue,Red,White' &&
      r.colorMarked === 'Cyan' &&
      r.heightEntries.join() === 'Normal,Tall' &&
      r.heightMarked === 'Normal' &&
      r.menuTitle === '2 items selected' &&
      r.magentaBefore === 0 &&
      r.magenta.clk > 20 && r.magenta.rst > 20 && r.magenta.en === 0 && r.magenta.count === 0 &&
      r.names.every((n) => r.before[n].height === 24) &&
      stacked &&
      r.valueHeights.join() === r.names.map((n) => r.after[n].height).join() &&
      r.clkColor === 'Magenta' &&
      r.clkHeight === 'Tall'
    )
  }
}
