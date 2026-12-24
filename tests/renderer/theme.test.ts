import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  DEFAULT_THEME_CHOICE,
  isThemeChoice,
  loadThemeChoice,
  resolveTheme,
  saveThemeChoice,
  THEME_CHOICES,
  THEME_STORAGE_KEY,
  WAVE_PALETTES,
  type ThemeName
} from '../../src/renderer/src/ui/theme'

const THEMES: ThemeName[] = ['dark', 'light']
const MIN_CONTRAST = 4.5

/** Relative luminance (WCAG 2) of a `#rgb` or `#rrggbb` color. */
function luminance(hex: string): number {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Contrast ratio (WCAG 2) between two colors, from 1 (the same) to 21 (black on white). */
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const css = readFileSync(join(__dirname, '../../src/renderer/src/app/styles.css'), 'utf8')
const BLOCK: Record<ThemeName, RegExp> = {
  dark: /^:root, :root\[data-theme='dark'\] \{\n([^}]*)\}/m,
  light: /^:root\[data-theme='light'\] \{\n([^}]*)\}/m
}
/** The `--name: value` pairs of the block of styles.css that defines a theme. */
function cssVariables(theme: ThemeName): Record<string, string> {
  const block = BLOCK[theme].exec(css)
  if (!block) throw new Error(`no ${theme} block in styles.css`)
  return Object.fromEntries([...block[1].matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map((m) => [m[1], m[2].trim()]))
}

describe('contrast', () => {
  it('follows the WCAG formula', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrast('#fff', '#ffffff')).toBeCloseTo(1, 5)
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
  })
})

describe('themes of styles.css', () => {
  it.each(THEMES)('%s: the text reads on the window and on the panels', (theme) => {
    const v = cssVariables(theme)
    expect(contrast(v['--text'], v['--bg'])).toBeGreaterThanOrEqual(MIN_CONTRAST)
    expect(contrast(v['--text'], v['--panel'])).toBeGreaterThanOrEqual(MIN_CONTRAST)
  })

  it('the two themes define the same variables', () => {
    expect(Object.keys(cssVariables('light')).sort()).toEqual(Object.keys(cssVariables('dark')).sort())
    expect(Object.keys(cssVariables('dark')).length).toBeGreaterThan(10)
  })

  it('has the dark theme dark and the light one light', () => {
    expect(luminance(cssVariables('dark')['--bg'])).toBeLessThan(0.1)
    expect(luminance(cssVariables('light')['--bg'])).toBeGreaterThan(0.8)
  })

  it('writes no color outside the two theme blocks', () => {
    const rules = css.replace(BLOCK.dark, '').replace(BLOCK.light, '')
    expect(rules.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g)).toBeNull()
  })
})

describe('wave palettes', () => {
  it.each(THEMES)('%s: the trace reads on the background', (theme) => {
    const p = WAVE_PALETTES[theme]
    expect(contrast(p.wave, p.bg)).toBeGreaterThanOrEqual(MIN_CONTRAST)
    expect(p.wave).toBe(p.signals.green)
  })

  it.each(THEMES)('%s: every signal color and the X, Z and U marks read on the background', (theme) => {
    const p = WAVE_PALETTES[theme]
    for (const color of [...Object.values(p.signals), p.x, p.z, p.u, p.text]) expect(contrast(color, p.bg), color).toBeGreaterThanOrEqual(3)
  })

  it('has the same signal color names in both themes', () => {
    expect(Object.keys(WAVE_PALETTES.light.signals)).toEqual(Object.keys(WAVE_PALETTES.dark.signals))
  })

  it('keeps black with a green trace for dark and white for light', () => {
    expect(WAVE_PALETTES.dark.bg).toBe('#000000')
    expect(WAVE_PALETTES.dark.wave).toBe('#3fe05a')
    expect(WAVE_PALETTES.light.bg).toBe('#ffffff')
  })
})

describe('theme choice', () => {
  /** A `localStorage` stand-in holding only the theme key. */
  const storageWith = (text: string | null) => {
    let value = text
    return {
      getItem: (key: string) => (key === THEME_STORAGE_KEY ? value : null),
      setItem: (key: string, v: string) => {
        if (key === THEME_STORAGE_KEY) value = v
      }
    }
  }

  it('is dark, light or system', () => {
    expect(THEME_CHOICES).toEqual(['dark', 'light', 'system'])
    expect(THEME_STORAGE_KEY).toBe('vhdlsim.theme')
    expect(isThemeChoice('light')).toBe(true)
    expect(isThemeChoice('blue')).toBe(false)
    expect(isThemeChoice(null)).toBe(false)
  })

  it('resolves system by the preference of the operating system', () => {
    expect(resolveTheme('dark', false)).toBe('dark')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })

  it('defaults to dark when nothing valid is saved', () => {
    expect(DEFAULT_THEME_CHOICE).toBe('dark')
    expect(loadThemeChoice(storageWith(null))).toBe('dark')
    expect(loadThemeChoice(storageWith('pink'))).toBe('dark')
    expect(
      loadThemeChoice({
        getItem: () => {
          throw new Error('no storage')
        }
      })
    ).toBe('dark')
  })

  it('saves and reads back the choice', () => {
    const storage = storageWith(null)
    for (const choice of THEME_CHOICES) {
      saveThemeChoice(choice, storage)
      expect(loadThemeChoice(storage)).toBe(choice)
    }
  })
})
