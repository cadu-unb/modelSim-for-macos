/**
 * Objects panel after Run -All. It has the columns Name, Value and Kind; the value follows the
 * active cursor; the kind is the port direction read from the VHDL of the entity of the instance
 * (`Signal` for the testbench, which has no ports). A header sorts, clicks select, Add to Wave and
 * double-click add signals, and dragging the selection to the signal list of the wave inserts it
 * where it is dropped, without duplicates. Ends with the inner instance listed, sorted by kind,
 * and two of its signals selected, for the screenshot.
 */
import { drag, script, waitFor, waitUntil } from './helpers.mjs'

const OBJS = `[...document.querySelectorAll('.objects .obj')]`
const NAMES = `${OBJS}.map((o) => o.querySelector('.obj-name').textContent)`
const KINDS = `${OBJS}.map((o) => o.querySelector('.obj-name').textContent + ':' + o.querySelector('.obj-kind').textContent)`
const WAVES = `[...document.querySelectorAll('.wave-names .wave-name')].map((w) => w.title.split(' ')[0])`
const INSTANCES = `[...document.querySelectorAll('.panel-project .sim-tree .tree-item')]`

export default {
  name: 'objects-panel',
  js: script(`
    const mouse = (el, type, init = {}) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, ...init }))
    const press = (el, init) => ['mousedown', 'mouseup', 'click'].forEach((type) => mouse(el, type, init))
    const obj = (name) => ${OBJS}.find((o) => o.querySelector('.obj-name').textContent === name)
    const valueOf = (name) => obj(name).querySelector('.obj-value').textContent
    const selected = () => ${OBJS}.filter((o) => o.classList.contains('sel')).map((o) => o.querySelector('.obj-name').textContent)
    const header = (label) => [...document.querySelectorAll('.objects-head span')].find((h) => h.textContent.startsWith(label))
    const frame = () => new Promise((f) => requestAnimationFrame(f))

    await ${waitFor('.wave-names .wave-name', 60000)}
    await ${waitFor('.objects .obj')}
    const head = [...document.querySelectorAll('.objects-head span')].map((h) => h.textContent)
    const draggable = ${OBJS}.every((o) => o.draggable)
    const button = document.querySelector('.objects-bar button').textContent
    const topKinds = ${KINDS}

    // value: at the end of the simulation without a cursor, then at the active cursor
    const atEnd = valueOf('count')
    await ${drag('.wave-area canvas', [0.1, 0.5], [0.3, 0.5], 4)}
    const atCursor = valueOf('count')
    const inWave = [...document.querySelectorAll('.wave-values .wave-value')][${WAVES}.indexOf('/counter_tb/count')].textContent
    await ${drag('.wave-area canvas', [0.3, 0.5], [0.6, 0.5], 4)}
    const atCursor2 = valueOf('count')

    // the inner instance: port directions come from the entity it instantiates
    const inner = ${INSTANCES}[1]
    inner.click()
    await ${waitUntil(`${NAMES}.includes('cnt')`)}
    const innerKinds = ${KINDS}

    // sorting
    const declared = ${NAMES}
    header('Name').click()
    await frame()
    const byName = ${NAMES}
    header('Name').click()
    await frame()
    const byNameDesc = ${NAMES}
    header('Kind').click()
    await frame()
    const byKind = ${KINDS}.map((k) => k.split(':')[1])

    // selection: click, Ctrl+click, Shift+click
    press(${OBJS}[0])
    await frame()
    press(${OBJS}[2], { ctrlKey: true })
    await frame()
    const toggled = selected().length
    press(${OBJS}[0])
    await frame()
    press(${OBJS}[3], { shiftKey: true })
    await frame()
    const ranged = selected().length

    // drag two selected signals to the second row of the wave: they land there, in order
    press(obj('cnt'))
    await frame()
    press(obj('tc'), { ctrlKey: true })
    await frame()
    const dragged = selected()
    const wavesBefore = ${WAVES}
    const dropOn = (source) => {
      const data = new DataTransfer()
      source.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: data }))
      const row = document.querySelectorAll('.wave-names .wave-name')[1]
      const r = row.getBoundingClientRect()
      const over = !row.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: data, clientX: r.left + 5, clientY: r.top + r.height / 2 }))
      row.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data, clientX: r.left + 5, clientY: r.top + r.height / 2 }))
      source.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: data }))
      return over
    }
    const accepted = dropOn(obj('tc'))
    await ${waitUntil(`${WAVES}.length === wavesBefore.length + 2`)}
    const wavesDropped = ${WAVES}
    // the same drop again adds nothing
    dropOn(obj('tc'))
    await frame()
    await frame()
    const wavesAgain = ${WAVES}

    // Add to Wave sends the selection; double-click sends one signal
    press(obj('en'))
    await frame()
    document.querySelector('.objects-bar button').click()
    await ${waitUntil(`${WAVES}.length === wavesDropped.length + 1`)}
    const afterButton = ${WAVES}
    mouse(obj('clk'), 'dblclick')
    await ${waitUntil(`${WAVES}.length === afterButton.length + 1`)}
    const afterDouble = ${WAVES}

    // left for the screenshot: sorted by kind, two signals selected
    press(obj('cnt'))
    await frame()
    press(obj('tc'), { ctrlKey: true })
    await frame()
    return { head, draggable, button, topKinds, atEnd, atCursor, atCursor2, inWave, innerKinds, declared, byName, byNameDesc, byKind, toggled, ranged, dragged, accepted, wavesBefore, wavesDropped, wavesAgain, afterButton, afterDouble }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    const sorted = [...r.declared].sort((a, b) => a.localeCompare(b))
    const dropped = r.dragged.map((n) => `/counter_tb/dut/${n}`)
    return (
      r.head.map((h) => h.trim()).join() === 'Name,Value,Kind' &&
      r.draggable &&
      r.button === 'Add to Wave' &&
      r.topKinds.length > 0 &&
      r.topKinds.every((k) => k.endsWith(':Signal')) &&
      r.atCursor === r.inWave &&
      r.atCursor !== r.atCursor2 &&
      r.atEnd !== '' &&
      r.innerKinds.join() === 'clk:In,rst:In,en:In,count:Out,tc:Out,cnt:Signal' &&
      r.byName.join() === sorted.join() &&
      r.byNameDesc.join() === [...sorted].reverse().join() &&
      r.byKind.join() === [...r.byKind].sort().join() &&
      r.toggled === 2 &&
      r.ranged === 4 &&
      r.dragged.length === 2 &&
      r.accepted &&
      r.wavesDropped.join() === [r.wavesBefore[0], ...dropped, ...r.wavesBefore.slice(1)].join() &&
      r.wavesAgain.join() === r.wavesDropped.join() &&
      r.afterButton.join() === [...r.wavesDropped, '/counter_tb/dut/en'].join() &&
      r.afterDouble.join() === [...r.afterButton, '/counter_tb/dut/clk'].join()
    )
  }
}
