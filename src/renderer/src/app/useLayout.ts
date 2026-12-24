/**
 * The arrangement of the window as React state: loaded from `localStorage` once, saved on every
 * change. The rules of the arrangement are in `ui/layout.ts`; this hook only holds it.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { loadLayout, saveLayout, type Layout } from '../ui/layout'

/** Give the current arrangement and `change`, which replaces it by what `fn` returns for it. */
export function useLayout() {
  const [layout, setLayout] = useState(loadLayout)
  /** what had the keyboard focus when the last change was asked for */
  const focused = useRef<Element | null>(null)

  useEffect(() => saveLayout(layout), [layout])

  // A panel that changes region is taken out of the page and put back, which drops the keyboard
  // focus of a field inside it: give it back.
  useLayoutEffect(() => {
    const el = focused.current
    focused.current = null
    if (el instanceof HTMLElement && el.isConnected && document.activeElement !== el && el.closest('.panel-host')) el.focus()
  }, [layout])

  const change = useCallback((fn: (layout: Layout) => Layout) => {
    focused.current = document.activeElement
    setLayout(fn)
  }, [])

  return { layout, change }
}
