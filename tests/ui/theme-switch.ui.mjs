/**
 * The `theme` command of the Transcript. After Run -All, `theme light` sets `data-theme="light"` on
 * <html>, the background of the body becomes light, the wave canvas is repainted on white without
 * reloading (the signals stay listed) and `localStorage` holds the choice; a value that is no theme
 * is an error and changes nothing; `theme dark` brings everything back.
 * Ends in the dark theme with the wave loaded, for the screenshot.
 */
import { script, transcriptLines, waitFor } from './helpers.mjs'

const KEY = 'vhdlsim.theme'

/** Mean of the three channels of a CSS `rgb(r, g, b)` color, 0 to 255. */
const brightness = (rgb) => {
  const [r, g, b] = rgb.match(/\d+/g).map(Number)
  return (r + g + b) / 3
}

export default {
  name: 'theme-switch',
  js: script(`
    const command = (text) => {
      const input = document.querySelector('.bottom form input')
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.form.requestSubmit()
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
    // share of the pixels of the wave canvas that are near white
    const waveWhite = () => {
      const canvas = document.querySelector('.wave-area canvas')
      const px = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      let n = 0
      for (let i = 0; i < px.length; i += 4) if (px[i] > 230 && px[i + 1] > 230 && px[i + 2] > 230) n++
      return n / (px.length / 4)
    }
    const state = () => ({
      theme: theme(),
      body: getComputedStyle(document.body).backgroundColor,
      stored: localStorage.getItem(${JSON.stringify(KEY)}),
      waveWhite: waveWhite(),
      signals: document.querySelectorAll('.wave-names .wave-name').length
    })

    await ${waitFor('.wave-names .wave-name', 60000)}
    // whatever theme an earlier run left chosen, start from the dark one
    command('theme dark')
    await until(() => theme() === 'dark')
    await frames()
    const start = state()

    command('theme light')
    await until(() => theme() === 'light')
    await frames()
    const light = state()

    command('theme pink')
    const error = await until(() => ${transcriptLines()}.find((l) => l.includes('Usage: theme')))
    const afterError = state()

    command('theme dark')
    await until(() => theme() === 'dark')
    await frames()
    const dark = state()
    return { start, light, error, afterError, dark }
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    return (
      r.start.theme === 'dark' &&
      brightness(r.start.body) < 60 &&
      r.start.waveWhite < 0.05 &&
      r.start.signals > 0 &&
      r.light.theme === 'light' &&
      brightness(r.light.body) > 200 &&
      r.light.stored === 'light' &&
      r.light.waveWhite > 0.5 &&
      r.light.signals === r.start.signals &&
      r.error.includes('Usage: theme <dark|light|system>') &&
      r.afterError.theme === 'light' &&
      r.afterError.stored === 'light' &&
      r.dark.theme === 'dark' &&
      brightness(r.dark.body) < 60 &&
      r.dark.stored === 'dark' &&
      r.dark.waveWhite < 0.05 &&
      r.dark.signals === r.start.signals
    )
  }
}
