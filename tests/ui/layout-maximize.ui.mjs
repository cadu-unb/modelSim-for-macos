/**
 * Maximizing. A double click on the header of the Transcript makes the panel take the whole
 * workspace (the width of the window) and hides the other panels and the center; nothing about it
 * is saved. Esc restores the arrangement as it was. The same double click restores too. A double
 * click on the tab bar of the center maximizes the center. Ctrl+Shift+M (View → Maximize Active
 * Panel) acts on the panel that has the keyboard focus: with the focus in the command field it
 * maximizes the Transcript, and pressed again it restores. Ends with the Transcript maximized, for
 * the screenshot.
 */
import { key, script, waitFor, waitUntil } from './helpers.mjs'

const KEY = 'vhdlsim.layout.v1'
const PLACES = `JSON.stringify(Object.fromEntries(['project', 'objects', 'transcript'].map((p) => [p, ['left', 'right', 'bottom'].find((r) => document.querySelector('.region-' + r + ' .panel-' + p)) ?? null])))`
const MAXIMIZED = `(document.querySelector('.workspace.maximized .maximized')?.className ?? '')`

export default {
  name: 'layout-maximize',
  cmds: [],
  js: script(`
    const byText = (selector, text) => [...document.querySelectorAll(selector)].find((el) => el.textContent.trim() === text)
    const dblclick = (selector) => document.querySelector(selector).dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, button: 0 }))
    const box = (selector) => {
      const r = document.querySelector(selector).getBoundingClientRect()
      return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)].join()
    }
    const shown = (selector) => getComputedStyle(document.querySelector(selector)).visibility === 'visible'
    const state = () => ({
      maximized: ${MAXIMIZED},
      transcript: box('.panel-transcript'),
      workspace: box('.workspace'),
      width: Math.round(document.querySelector('.panel-transcript').getBoundingClientRect().width),
      shown: ['.panel-transcript', '.panel-project', '.panel-objects', '.center'].filter(shown).join(),
      places: ${PLACES}
    })

    await ${waitFor('.panel-project .project .file')}
    // whatever arrangement an earlier run left saved, start from the default one
    byText('.menu-title', 'View').click()
    byText('.menu-item > span:first-child', 'Reset Layout').click()
    await ${waitFor('.region-bottom .panel-transcript')}
    const viewItems = (byText('.menu-title', 'View').click(), [...document.querySelectorAll('.menu-item')].map((i) => i.textContent.trim()))
    byText('.menu-title', 'View').click()
    const before = state()
    const savedBefore = localStorage.getItem(${JSON.stringify(KEY)})

    dblclick('.panel-transcript .panel-head')
    await ${waitUntil(`${MAXIMIZED}.includes('panel-host')`)}
    const max = state()
    const windowWidth = window.innerWidth
    const savedMax = localStorage.getItem(${JSON.stringify(KEY)})

    ${key('Escape')}
    await ${waitUntil(`!document.querySelector('.maximized')`)}
    const restored = state()

    // the same double click restores
    dblclick('.panel-transcript .panel-head')
    await ${waitUntil(`${MAXIMIZED}.includes('panel-host')`)}
    dblclick('.panel-transcript .panel-head')
    await ${waitUntil(`!document.querySelector('.maximized')`)}
    const toggled = state()

    // the tab bar of the center
    dblclick('.center .tabs')
    await ${waitUntil(`${MAXIMIZED}.includes('center')`)}
    const center = { ...state(), box: box('.center') }
    ${key('Escape')}
    await ${waitUntil(`!document.querySelector('.maximized')`)}

    // the shortcut, with the focus in the command field of the Transcript
    document.querySelector('.bottom form input').focus()
    ${key('M', { ctrl: true, shift: true })}
    await ${waitUntil(`${MAXIMIZED}.includes('panel-host')`)}
    const byKey = state()
    const focusKept = document.activeElement === document.querySelector('.bottom form input')
    ${key('M', { ctrl: true, shift: true })}
    await ${waitUntil(`!document.querySelector('.maximized')`)}
    const byKeyRestored = state()
    // with the focus outside the panels, it is the center
    document.activeElement.blur()
    ${key('M', { ctrl: true, shift: true })}
    await ${waitUntil(`${MAXIMIZED}.includes('center')`)}
    const byKeyCenter = state()
    ${key('M', { ctrl: true, shift: true })}
    await ${waitUntil(`!document.querySelector('.maximized')`)}

    const savedAfter = localStorage.getItem(${JSON.stringify(KEY)})
    // for the screenshot
    dblclick('.panel-transcript .panel-head')
    await ${waitUntil(`${MAXIMIZED}.includes('panel-host')`)}
    return { viewItems, before, max, windowWidth, restored, toggled, center, byKey, focusKept, byKeyRestored, byKeyCenter, savedSame: savedBefore === savedMax && savedMax === savedAfter, savedHasMax: /maxim/i.test(savedAfter) }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    const all = '.panel-transcript,.panel-project,.panel-objects,.center'
    const same = (s) => s.maximized === '' && s.transcript === r.before.transcript && s.shown === all && s.places === r.before.places
    return (
      r.viewItems.some((i) => i.startsWith('Maximize Active Panel') && i.endsWith('Ctrl+Shift+M')) &&
      r.before.maximized === '' &&
      r.before.shown === all &&
      r.before.width < r.windowWidth &&
      r.max.width === r.windowWidth &&
      r.max.transcript === r.max.workspace &&
      r.max.shown === '.panel-transcript' &&
      r.max.places === r.before.places &&
      same(r.restored) &&
      same(r.toggled) &&
      r.center.box === r.center.workspace &&
      r.center.shown === '.center' &&
      r.byKey.transcript === r.byKey.workspace &&
      r.byKey.shown === '.panel-transcript' &&
      r.focusKept &&
      same(r.byKeyRestored) &&
      r.byKeyCenter.shown === '.center' &&
      r.savedSame &&
      !r.savedHasMax
    )
  }
}
