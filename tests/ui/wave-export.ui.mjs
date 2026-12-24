/**
 * Export of the wave window as a PNG image: File → Export Wave Image… opens the small dialog with
 * the two backgrounds (dark is the default) and Cancel exports nothing; the Image button of the
 * wave toolbar opens it again and, with Light chosen, Export… composes the image and hands it to
 * the native save dialog. The PNG is read on its way out (`toDataURL`): it is as wide as the
 * names, values and waves on screen at twice the resolution, white, with dark texts and traces.
 * The native dialog cannot be driven from the page, so the file itself is not written here.
 * Ends with the exported image shown over the page, for the screenshot.
 */
import { script, waitFor } from './helpers.mjs'

export default {
  name: 'wave-export',
  js: script(`
    const press = (el) => {
      const r = el.getBoundingClientRect()
      const at = { bubbles: true, cancelable: true, button: 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }
      for (const type of ['mousedown', 'mouseup', 'click']) el.dispatchEvent(new MouseEvent(type, at))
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
    const dialog = () => document.querySelector('.modal.export-image')
    const dialogButton = (text) => [...dialog().querySelectorAll('button')].find((b) => b.textContent.trim() === text)

    await ${waitFor('.wave-names .wave-name', 60000)}

    // a cursor, so that the Value column of the image has something to show
    const canvas = document.querySelector('.wave-area canvas')
    const box = canvas.getBoundingClientRect()
    canvas.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, clientX: box.left + box.width * 0.6, clientY: box.top + 5 }))
    window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    await until(() => document.querySelector('.wave-values').textContent.trim())

    // every PNG that leaves a canvas is kept, the last one in exported
    let exported = null
    let exports = 0
    const toDataURL = HTMLCanvasElement.prototype.toDataURL
    HTMLCanvasElement.prototype.toDataURL = function (...args) {
      const url = toDataURL.apply(this, args)
      exported = url
      exports++
      return url
    }

    // from the menu: the dialog, its choices, and Cancel
    press(document.querySelector('.menubar .menu-title'))
    const item = await until(() => [...document.querySelectorAll('.menu-popup .menu-item')].find((i) => i.textContent.includes('Export Wave Image')))
    const menuDisabled = item.classList.contains('disabled')
    press(item)
    await until(dialog)
    const choices = [...dialog().querySelectorAll('label')].map((l) => l.textContent.trim())
    const defaultChoice = dialog().querySelector('input:checked').value
    press(dialogButton('Cancel'))
    await until(() => !dialog())
    const exportsAfterCancel = exports

    // from the button of the wave toolbar: light background, Export…
    const button = document.querySelector('.wave-toolbar button.export')
    const buttonText = button.textContent.trim()
    button.click()
    await until(dialog)
    dialog().querySelector('input[value="light"]').click()
    await until(() => dialog().querySelector('input:checked').value === 'light')
    dialog().requestSubmit()
    await until(() => exported)
    const closedOnExport = !dialog()

    // what the image is
    const img = new Image()
    img.src = exported
    await img.decode()
    const k = 2 * (window.devicePixelRatio || 1)
    const nameW = document.querySelector('.wave-names').getBoundingClientRect().width
    const valueW = document.querySelector('.wave-values').getBoundingClientRect().width
    const area = document.querySelector('.wave-area')
    // names, line between the columns, values, bar of 5 px, waves
    const screenW = nameW + 1 + valueW + 5 + area.clientWidth
    const copy = document.createElement('canvas')
    copy.width = img.width
    copy.height = img.height
    const g = copy.getContext('2d')
    g.drawImage(img, 0, 0)
    const count = (x, y, w, h, test) => {
      const px = g.getImageData(Math.round(x), Math.round(y), Math.round(w), Math.round(h)).data
      let n = 0
      for (let i = 0; i < px.length; i += 4) if (test(px[i], px[i + 1], px[i + 2])) n++
      return n
    }
    const white = (r, gr, b) => r > 240 && gr > 240 && b > 240
    const dark = (r, gr, b) => r < 90 && gr < 90 && b < 90
    const green = (r, gr, b) => gr > r + 60 && gr > b + 50
    const rulerH = 28 * k
    const listW = (nameW + 1 + valueW) * k
    const wavesX = listW + 5 * k
    const result = {
      menuDisabled, choices, defaultChoice, exportsAfterCancel, buttonText, closedOnExport, exports,
      isPng: exported.startsWith('data:image/png;base64,'),
      width: img.width,
      height: img.height,
      expectedWidth: Math.round(screenW * k),
      minHeight: Math.round((28 + 24) * k),
      whiteShare: count(0, 0, img.width, img.height, white) / (img.width * img.height),
      darkInNames: count(0, rulerH, nameW * k, img.height - rulerH, dark),
      darkInValues: count((nameW + 1) * k, rulerH, valueW * k, img.height - rulerH, (r, gr, b) => r < 160 && b < 60 && gr < 130),
      darkInRuler: count(wavesX, 0, img.width - wavesX, rulerH, dark),
      greenInWaves: count(wavesX, rulerH, img.width - wavesX, img.height - rulerH, green),
      greenInList: count(0, rulerH, listW, img.height - rulerH, green),
      errors: [...document.querySelectorAll('.transcript-body .tl.err')].map((l) => l.textContent)
    }

    // the exported image over the page, for the screenshot
    img.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);max-width:92vw;max-height:80vh;border:2px solid #e5a33b;box-shadow:0 0 0 9999px rgba(0,0,0,.6);z-index:99999'
    document.body.appendChild(img)
    await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)))
    return result
  `),
  expect: (text) => {
    const r = JSON.parse(text)
    return (
      r.menuDisabled === false &&
      r.choices.length === 2 && /^Dark/.test(r.choices[0]) && /^Light/.test(r.choices[1]) &&
      r.defaultChoice === 'dark' &&
      r.exportsAfterCancel === 0 &&
      r.buttonText === 'Image' &&
      r.closedOnExport === true &&
      r.exports === 1 &&
      r.isPng === true &&
      Math.abs(r.width - r.expectedWidth) <= 4 &&
      r.height >= r.minHeight &&
      r.whiteShare > 0.5 &&
      r.darkInNames > 50 &&
      r.darkInValues > 20 &&
      r.darkInRuler > 20 &&
      r.greenInWaves > 200 &&
      r.greenInList === 0 &&
      r.errors.length === 0
    )
  }
}
