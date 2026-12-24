/**
 * The theme items of the View menu. After Run -All, `Theme: Light` paints the window with the light
 * theme: the item takes the mark that `Theme: Dark` had, the wave canvas is repainted on white and
 * the editor, once a file is open, follows the theme both ways. `Theme: System` follows `prefers-color-scheme` and is saved
 * as `system`. Ends in the light theme with the wave loaded, for the screenshot.
 * The saved choice is put back to `dark` at the end, straight in `localStorage`, so that the
 * scripts that run after this one start in the dark theme while the page stays light for the capture.
 */
import { script, waitFor } from './helpers.mjs'

const KEY = 'vhdlsim.theme'

export default {
  name: 'theme-light',
  js: script(`
    const byText = (selector, text) => [...document.querySelectorAll(selector)].find((el) => el.textContent.trim() === text)
    const openView = () => byText('.menu-title', 'View').click()
    const viewMenu = (label) => {
      openView()
      byText('.menu-item > span:first-child', label).click()
    }
    /** labels of the marked theme items of the View menu */
    const checkedThemes = () => {
      openView()
      const labels = [...document.querySelectorAll('.menu-item.checked > span:first-child')].map((s) => s.textContent).filter((l) => l.startsWith('Theme'))
      openView()
      return labels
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
    const theme = () => document.documentElement.dataset.theme
    const stored = () => localStorage.getItem(${JSON.stringify(KEY)})
    // share of the pixels of the wave canvas that are near white
    const waveWhite = () => {
      const canvas = document.querySelector('.wave-area canvas')
      const px = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      let n = 0
      for (let i = 0; i < px.length; i += 4) if (px[i] > 230 && px[i + 1] > 230 && px[i + 2] > 230) n++
      return n / (px.length / 4)
    }
    // the editor marks its element with the base of its theme: vs-dark or vs
    const editorDark = () => document.querySelector('.monaco-editor')?.classList.contains('vs-dark') ?? null
    const state = () => ({ theme: theme(), stored: stored(), checked: checkedThemes(), waveWhite: waveWhite() })

    await ${waitFor('.wave-names .wave-name', 60000)}
    // whatever theme an earlier run left chosen, start from the dark one
    viewMenu('Theme: Dark')
    await until(() => theme() === 'dark')
    await frames()
    const themeItems = (openView(), [...document.querySelectorAll('.menu-item > span:first-child')].map((s) => s.textContent).filter((l) => l.startsWith('Theme')))
    openView()
    const dark = state()

    viewMenu('Theme: System')
    await until(() => stored() === 'system')
    await frames()
    const system = { ...state(), prefersDark: matchMedia('(prefers-color-scheme: dark)').matches }

    viewMenu('Theme: Light')
    await until(() => theme() === 'light')
    await frames()
    const light = state()

    // the editor, with a file open: it follows the theme both ways without being reopened
    const sideTab = document.querySelector('.side-tab.active').textContent
    byText('.side-tab', 'Project').click()
    ;(await ${waitFor('.file')}).click()
    await ${waitFor('.monaco-editor')}
    const editor = [editorDark()]
    viewMenu('Theme: Dark')
    await until(() => editorDark() === true)
    editor.push(editorDark())
    viewMenu('Theme: Light')
    await until(() => editorDark() === false)
    editor.push(editorDark())
    byText('.side-tab', sideTab).click()
    document.querySelector('.wave-tab').click()
    await until(() => document.querySelector('.wave-tab.active'))
    await frames()
    const end = state()

    localStorage.setItem(${JSON.stringify(KEY)}, 'dark')
    return { themeItems, dark, system, light, editor, end }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    return (
      r.themeItems.join() === 'Theme: Dark,Theme: Light,Theme: System' &&
      r.dark.theme === 'dark' &&
      r.dark.stored === 'dark' &&
      r.dark.checked.join() === 'Theme: Dark' &&
      r.dark.waveWhite < 0.05 &&
      r.system.stored === 'system' &&
      r.system.theme === (r.system.prefersDark ? 'dark' : 'light') &&
      r.system.checked.join() === 'Theme: System' &&
      r.light.theme === 'light' &&
      r.light.stored === 'light' &&
      r.light.checked.join() === 'Theme: Light' &&
      r.light.waveWhite > 0.5 &&
      r.editor.join() === 'false,true,false' &&
      r.end.theme === 'light' &&
      r.end.checked.join() === 'Theme: Light' &&
      r.end.waveWhite > 0.5
    )
  }
}
