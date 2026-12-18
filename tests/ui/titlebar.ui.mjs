/** Title bar of the frameless window: three window buttons, five menus, and File opens a list of items. */
import { click, script, waitFor } from './helpers.mjs'

export default {
  name: 'titlebar',
  cmds: [],
  js: script(`
    await ${waitFor('.menubar .menu-title')}
    const titles = [...document.querySelectorAll('.menubar .menu-title')].map((t) => t.textContent)
    ${click('.menubar .menu-title')}
    return {
      buttons: document.querySelectorAll('.titlebar .win-btn').length,
      titles,
      fileItems: document.querySelectorAll('.menu-popup .menu-item').length
    }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    return r.buttons === 3 && r.titles.length === 5 && r.titles[0] === 'File' && r.fileItems > 0
  }
}
