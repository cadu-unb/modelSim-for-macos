/**
 * The arrangement is saved. After Run -All, `Objects` in the View menu hides the Objects panel:
 * the right region disappears, the item loses its mark, the Objects button of the wave toolbar is
 * released and `localStorage` holds the panel as hidden. `Reset Layout` brings it back and saves
 * the default arrangement. Ends with the default arrangement, for the screenshot.
 */
import { script, waitFor, waitUntil } from './helpers.mjs'

const KEY = 'vhdlsim.layout.v1'
const STORED = `JSON.parse(localStorage.getItem(${JSON.stringify(KEY)}))`
const PLACES = `Object.fromEntries(['project', 'objects', 'transcript'].map((p) => [p, ['left', 'right', 'bottom'].find((r) => document.querySelector('.region-' + r + ' .panel-' + p)) ?? null]))`

export default {
  name: 'layout-persist',
  js: script(`
    const byText = (selector, text) => [...document.querySelectorAll(selector)].find((el) => el.textContent.trim() === text)
    const openView = () => byText('.menu-title', 'View').click()
    const viewMenu = (label) => {
      openView()
      byText('.menu-item > span:first-child', label).click()
    }
    /** labels of the marked panel items of the View menu (the theme items, marked too, are not of this script) */
    const checked = () => {
      openView()
      const labels = [...document.querySelectorAll('.menu-item.checked > span:first-child')].map((s) => s.textContent).filter((l) => !l.startsWith('Theme'))
      openView()
      return labels
    }
    const objectsButton = () => document.querySelector('.wave-toolbar .objects-toggle').classList.contains('on')

    await ${waitFor('.wave-names .wave-name', 60000)}
    // whatever arrangement an earlier run left saved, start from the default one
    viewMenu('Reset Layout')
    await ${waitFor('.region-right .panel-objects .obj')}
    const viewItems = (openView(), [...document.querySelectorAll('.menu-item > span:first-child')].map((s) => s.textContent).slice(0, 4))
    openView()
    const before = { places: ${PLACES}, checked: checked(), button: objectsButton() }

    viewMenu('Objects')
    await ${waitUntil(`!document.querySelector('.panel-objects')`)}
    await ${waitUntil(`${STORED}.panels.objects.visible === false`)}
    const hidden = { places: ${PLACES}, checked: checked(), button: objectsButton(), rightRegion: !!document.querySelector('.region-right'), stored: ${STORED}.panels.objects }

    viewMenu('Reset Layout')
    await ${waitFor('.region-right .panel-objects .obj')}
    await ${waitUntil(`${STORED}.panels.objects.visible === true`)}
    const after = { places: ${PLACES}, checked: checked(), button: objectsButton(), stored: ${STORED}.panels.objects }
    return { viewItems, before, hidden, after }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    const standard = JSON.stringify({ project: 'left', objects: 'right', transcript: 'bottom' })
    return (
      r.viewItems.join() === 'Project,Objects,Transcript,Reset Layout' &&
      JSON.stringify(r.before.places) === standard &&
      r.before.checked.join() === 'Project,Objects,Transcript' &&
      r.before.button &&
      JSON.stringify(r.hidden.places) === JSON.stringify({ project: 'left', objects: null, transcript: 'bottom' }) &&
      r.hidden.checked.join() === 'Project,Transcript' &&
      !r.hidden.button &&
      !r.hidden.rightRegion &&
      r.hidden.stored.visible === false &&
      r.hidden.stored.region === 'right' &&
      JSON.stringify(r.after.places) === standard &&
      r.after.checked.join() === 'Project,Objects,Transcript' &&
      r.after.button &&
      r.after.stored.visible === true
    )
  }
}
