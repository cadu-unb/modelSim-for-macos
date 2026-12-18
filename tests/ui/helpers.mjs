/**
 * Pieces of page JavaScript, as text, to compose the `js` of an interface script (*.ui.mjs).
 * Each helper returns an expression; the ones that wait return a promise, to be used with `await`
 * inside `script()`. They fire DOM events from the page: no physical mouse or keyboard is involved.
 * The repo writes no semicolons, so an expression used as a statement must not start with `(`
 * (it would be read as a call of the previous line): `click` and `key` start with `void`.
 *
 *   js: script(`
 *     await ${waitFor('.menu-title')}
 *     ${click('.menu-title')}
 *     return document.querySelectorAll('.menu-item').length
 *   `)
 */

const q = (value) => JSON.stringify(value)

/** Wrap statements (may use `await` and `return`) into the async expression the smoke test evaluates. */
export function script(body) {
  return `(async () => {${body}\n})()`
}

/** Promise that resolves after `ms` milliseconds. */
export function sleep(ms) {
  return `new Promise((r) => setTimeout(r, ${ms}))`
}

/**
 * Promise that resolves with the value of `expression` as soon as it is truthy, polled every 100 ms;
 * rejects after `timeoutMs`. `expression` is page JavaScript, as text.
 */
export function waitUntil(expression, timeoutMs = 30000) {
  return `new Promise((resolve, reject) => {
    const t0 = Date.now()
    const poll = () => {
      const v = (${expression})
      if (v) resolve(v)
      else if (Date.now() - t0 > ${timeoutMs}) reject(new Error('timeout waiting for ' + ${q(expression)}))
      else setTimeout(poll, 100)
    }
    poll()
  })`
}

/** Promise that resolves with the first element matching `selector` once it exists. */
export function waitFor(selector, timeoutMs = 30000) {
  return waitUntil(`document.querySelector(${q(selector)})`, timeoutMs)
}

/** Click the first element matching `selector` (mousedown, mouseup, click at its center). */
export function click(selector) {
  return `void (() => {
    const el = document.querySelector(${q(selector)})
    const r = el.getBoundingClientRect()
    const at = { bubbles: true, cancelable: true, button: 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }
    for (const type of ['mousedown', 'mouseup', 'click']) el.dispatchEvent(new MouseEvent(type, at))
  })()`
}

/**
 * Promise that drags the left button over the first element matching `selector`: mousedown at
 * `from`, `steps` mousemove events and mouseup at `to`, one event per animation frame.
 * `from` and `to` are `[x, y]` as fractions of the element's box (0 to 1).
 */
export function drag(selector, from, to, steps = 8) {
  return `(async () => {
    const el = document.querySelector(${q(selector)})
    const r = el.getBoundingClientRect()
    const [from, to] = ${q([from, to])}
    const at = (k) => ({
      bubbles: true, cancelable: true, button: 0, buttons: 1,
      clientX: r.left + r.width * (from[0] + (to[0] - from[0]) * k),
      clientY: r.top + r.height * (from[1] + (to[1] - from[1]) * k)
    })
    const frame = () => new Promise((f) => requestAnimationFrame(f))
    el.dispatchEvent(new MouseEvent('mousedown', at(0)))
    for (let i = 1; i <= ${steps}; i++) {
      await frame()
      el.dispatchEvent(new MouseEvent('mousemove', at(i / ${steps})))
    }
    await frame()
    el.dispatchEvent(new MouseEvent('mouseup', { ...at(1), buttons: 0 }))
    await frame()
  })()`
}

/**
 * Press and release a key on the focused element. `key` is a KeyboardEvent.key value ('b', 'F9');
 * `modifiers` is `{ ctrl?, shift?, alt?, meta? }`.
 */
export function key(key, modifiers = {}) {
  const init = {
    key,
    bubbles: true,
    cancelable: true,
    ctrlKey: !!modifiers.ctrl,
    shiftKey: !!modifiers.shift,
    altKey: !!modifiers.alt,
    metaKey: !!modifiers.meta
  }
  return `void (() => {
    const target = document.activeElement ?? document.body
    target.dispatchEvent(new KeyboardEvent('keydown', ${q(init)}))
    target.dispatchEvent(new KeyboardEvent('keyup', ${q(init)}))
  })()`
}

/** The Transcript lines, top to bottom, as an array of strings. */
export function transcriptLines() {
  return `[...document.querySelectorAll('.transcript-body .tl')].map((l) => l.textContent)`
}
