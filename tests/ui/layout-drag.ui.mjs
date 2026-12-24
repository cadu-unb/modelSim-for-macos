/**
 * Dragging a panel by its header. A press that moves 3 px shows no drop band and moves nothing.
 * Dragging the header of Project to the band on the right shows the three bands, highlights the
 * one under the pointer and, on release, takes the panel to the right region, after Objects (the
 * left region disappears and the arrangement is saved). A drag ended with Esc, or released outside
 * the bands, moves nothing. Released over the upper half of Objects, Project goes before it; over
 * the lower half, after it. Ends in the middle of a drag of the Transcript, with the pointer over
 * the band on the right, for the screenshot.
 */
import { script, waitFor, waitUntil } from './helpers.mjs'

const KEY = 'vhdlsim.layout.v1'
const PLACES = `Object.fromEntries(['project', 'objects', 'transcript'].map((p) => [p, ['left', 'right', 'bottom'].find((r) => document.querySelector('.region-' + r + ' .panel-' + p)) ?? null]))`
const RIGHT_ORDER = `[...document.querySelectorAll('.region-right .panel')].map((p) => [...p.classList].find((c) => c.startsWith('panel-')).slice(6)).join()`

export default {
  name: 'layout-drag',
  cmds: [],
  js: script(`
    const byText = (selector, text) => [...document.querySelectorAll(selector)].find((el) => el.textContent.trim() === text)
    const frame = () => new Promise((f) => requestAnimationFrame(f))
    const pointer = (target, type, [x, y]) =>
      target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y }))
    const center = (selector) => {
      const r = document.querySelector(selector).getBoundingClientRect()
      return [r.left + r.width / 2, r.top + r.height / 2]
    }
    /** press the header of a panel and move the pointer to the point 'to' (window coordinates), without releasing */
    const dragTo = async (panel, to, steps = 8) => {
      const head = document.querySelector('.panel-' + panel + ' .panel-head')
      const from = center('.panel-' + panel + ' .panel-head')
      pointer(head, 'pointerdown', from)
      for (let i = 1; i <= steps; i++) {
        await frame()
        pointer(document.body, 'pointermove', [from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps])
      }
      await frame()
    }
    const release = async (at) => {
      pointer(document.body, 'pointerup', at)
      await frame()
    }
    const zones = () => [...document.querySelectorAll('.drop-zone')].map((z) => z.dataset.region + (z.classList.contains('on') ? '*' : '')).join()
    const work = () => document.querySelector('.workspace').getBoundingClientRect()
    /** a point inside the band on the right, at the fraction 'k' of the height of the element 'selector' */
    const onRight = (selector, k) => {
      const r = document.querySelector(selector).getBoundingClientRect()
      return [work().right - 30, r.top + r.height * k]
    }

    await ${waitFor('.panel-project .project .file')}
    // whatever arrangement an earlier run left saved, start from the default one
    byText('.menu-title', 'View').click()
    byText('.menu-item > span:first-child', 'Reset Layout').click()
    await ${waitFor('.region-left .panel-project')}
    const start = ${PLACES}

    // 3 px: not a drag
    const head = center('.panel-project .panel-head')
    await dragTo('project', [head[0] + 3, head[1]], 3)
    const shortZones = zones()
    await release([head[0] + 3, head[1]])
    const afterShort = ${PLACES}

    // to the band on the right, over the lower half of Objects
    const noZonesBefore = zones()
    await dragTo('project', onRight('.workspace', 0.9))
    const dragZones = zones()
    await release(onRight('.workspace', 0.9))
    await ${waitFor('.region-right .panel-project')}
    const afterDrag = ${PLACES}
    const orderAfterDrag = ${RIGHT_ORDER}
    const leftGone = !document.querySelector('.region-left')
    const zonesAfterDrop = zones()
    const saved = await ${waitUntil(`JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).panels.project.region === 'right'`)}

    // Esc cancels: the release that follows moves nothing
    await dragTo('project', [work().left + 30, work().top + 60])
    const escZonesBefore = zones()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await frame()
    const escZonesAfter = zones()
    await release([work().left + 30, work().top + 60])
    const afterEsc = ${PLACES}

    // released outside the bands (the middle of the workspace, above the bottom band): nothing moves
    const outside = [work().left + work().width / 2, work().top + work().height * 0.3]
    await dragTo('project', outside)
    const outsideZones = zones()
    await release(outside)
    const afterOutside = ${PLACES}
    const orderAfterOutside = ${RIGHT_ORDER}

    // order inside the region: upper half of Objects = before it, lower half = after it
    const upper = onRight('.panel-objects', 0.25)
    await dragTo('project', upper)
    await release(upper)
    const orderUpper = await ${waitUntil(`${RIGHT_ORDER} === 'project,objects' && ${RIGHT_ORDER}`)}
    const lower = onRight('.panel-objects', 0.75)
    await dragTo('project', lower)
    await release(lower)
    const orderLower = await ${waitUntil(`${RIGHT_ORDER} === 'objects,project' && ${RIGHT_ORDER}`)}

    // the next scripts start from the default arrangement; the page stays in the middle of a drag for the screenshot
    localStorage.removeItem(${JSON.stringify(KEY)})
    await dragTo('transcript', onRight('.workspace', 0.4))
    const shotZones = zones()
    return { start, shortZones, afterShort, noZonesBefore, dragZones, afterDrag, orderAfterDrag, leftGone, zonesAfterDrop, saved, escZonesBefore, escZonesAfter, afterEsc, outsideZones, afterOutside, orderAfterOutside, orderUpper, orderLower, shotZones }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    const places = (p) => `${p.project},${p.objects},${p.transcript}`
    return (
      places(r.start) === 'left,right,bottom' &&
      r.shortZones === '' &&
      places(r.afterShort) === 'left,right,bottom' &&
      r.noZonesBefore === '' &&
      r.dragZones === 'left,right*,bottom' &&
      places(r.afterDrag) === 'right,right,bottom' &&
      r.orderAfterDrag === 'objects,project' &&
      r.leftGone &&
      r.zonesAfterDrop === '' &&
      r.saved === true &&
      r.escZonesBefore === 'left*,right,bottom' &&
      r.escZonesAfter === '' &&
      places(r.afterEsc) === 'right,right,bottom' &&
      r.outsideZones === 'left,right,bottom' &&
      places(r.afterOutside) === 'right,right,bottom' &&
      r.orderAfterOutside === 'objects,project' &&
      r.orderUpper === 'project,objects' &&
      r.orderLower === 'objects,project' &&
      r.shotZones === 'left,right*,bottom'
    )
  }
}
