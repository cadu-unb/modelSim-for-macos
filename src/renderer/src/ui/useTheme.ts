/**
 * The theme in use, applied to the page: the choice (see `theme.ts`) is kept here, written as
 * `data-theme` on `<html>` and saved in `localStorage`; React components read it with the hooks.
 * Does not hold any color: those are in app/styles.css and in the palettes of `theme.ts`.
 */
import { useSyncExternalStore } from 'react'
import { loadThemeChoice, resolveTheme, saveThemeChoice, type ThemeChoice, type ThemeName } from './theme'

let choice: ThemeChoice | null = null
/** called with the `--bg` of the theme just applied; set by `initTheme` */
let reportBackground: ((color: string) => void) | null = null
const listeners = new Set<() => void>()

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)')

/** The choice of the user: the saved one until `setThemeChoice` changes it. */
export function themeChoice(): ThemeChoice {
  return (choice ??= loadThemeChoice())
}

/** The theme the page is painted with: the choice, with `system` resolved. */
export function currentTheme(): ThemeName {
  return resolveTheme(themeChoice(), systemDark().matches)
}

function apply() {
  const root = document.documentElement
  root.dataset.theme = currentTheme()
  // the stylesheet is the only place that knows the colors: read the background back from it
  const background = getComputedStyle(root).getPropertyValue('--bg').trim()
  if (background) reportBackground?.(background)
  for (const l of listeners) l()
}

/**
 * Apply the saved choice to the page and keep following the operating system while the choice is
 * `system`. To be called once, before the first render, so that the page never shows the wrong
 * theme. `onBackground` receives the background color (`--bg`, e.g. `#1e1f22`) of each theme applied.
 */
export function initTheme(onBackground: (color: string) => void): void {
  reportBackground = onBackground
  apply()
  systemDark().addEventListener('change', () => themeChoice() === 'system' && apply())
}

/** Change the choice: repaint the page with it and save it. */
export function setThemeChoice(next: ThemeChoice): void {
  choice = next
  saveThemeChoice(next)
  apply()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** Theme the page is painted with; the component renders again when it changes. */
export function useTheme(): ThemeName {
  return useSyncExternalStore(subscribe, currentTheme)
}

/** Choice of the user (may be `system`); the component renders again when it changes. */
export function useThemeChoice(): ThemeChoice {
  return useSyncExternalStore(subscribe, themeChoice)
}
