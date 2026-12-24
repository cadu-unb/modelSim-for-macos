/**
 * Themes of the interface (dark and light) and the visual constants needed outside CSS. A canvas
 * and the Monaco editor cannot read CSS variables, so the list of `--font-mono` (app/styles.css)
 * is repeated here (keep the two in step) and the colors of the wave canvases live here, one
 * palette per theme. The colors of everything drawn with CSS are in app/styles.css. Pure data and
 * functions: applying a theme to the page is done by `useTheme.ts`.
 */

/** Monospaced font stack for canvas and editor text, e.g. `'11px ' + MONO_FONT`. */
export const MONO_FONT = "ui-monospace, 'JetBrains Mono', 'Cascadia Mono', 'Ubuntu Mono', 'DejaVu Sans Mono', Menlo, monospace"

/** A set of colors the interface can be painted with; the value of `data-theme` on `<html>`. */
export type ThemeName = 'dark' | 'light'

/** What the user chooses: one of the themes, or `system` to follow the preference of the operating system. */
export type ThemeChoice = ThemeName | 'system'

/** The choices, in the order the View menu lists them. */
export const THEME_CHOICES: ThemeChoice[] = ['dark', 'light', 'system']

/** Choice of a user who has never chosen. */
export const DEFAULT_THEME_CHOICE: ThemeChoice = 'dark'

/** Key of the choice in `localStorage`; its value is one of `THEME_CHOICES`. */
export const THEME_STORAGE_KEY = 'vhdlsim.theme'

/** Tell whether `value` is one of `THEME_CHOICES`. */
export const isThemeChoice = (value: unknown): value is ThemeChoice => THEME_CHOICES.includes(value as ThemeChoice)

/** Theme a choice stands for; `systemDark` tells whether the operating system prefers dark colors. */
export const resolveTheme = (choice: ThemeChoice, systemDark: boolean): ThemeName => (choice === 'system' ? (systemDark ? 'dark' : 'light') : choice)

/** Read the saved choice; the default one when nothing valid is saved or the storage cannot be read. */
export function loadThemeChoice(storage: Pick<Storage, 'getItem'> = localStorage): ThemeChoice {
  try {
    const saved = storage.getItem(THEME_STORAGE_KEY)
    return isThemeChoice(saved) ? saved : DEFAULT_THEME_CHOICE
  } catch {
    return DEFAULT_THEME_CHOICE
  }
}

/** Save the choice; a storage that refuses the write is ignored (the choice then lasts until the window closes). */
export function saveThemeChoice(choice: ThemeChoice, storage: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    storage.setItem(THEME_STORAGE_KEY, choice)
  } catch {
    /* the choice is a preference: losing it is not an error */
  }
}

// ---------- wave canvases ----------

/** Trace colors a signal can be drawn in, by name, on the black background of the dark theme. */
const DARK_SIGNALS = {
  green: '#3fe05a',
  yellow: '#f5e663',
  cyan: '#40e0e0',
  magenta: '#ff6bff',
  orange: '#ffa64d',
  blue: '#6ea8ff',
  red: '#ff6b6b',
  white: '#f2f2f2'
} as const

/** Name of a color a signal can be drawn in; the same names in every theme. */
export type WaveColor = keyof typeof DARK_SIGNALS

// every trace color darkened until it reads on white; `white` has no light counterpart and becomes near black
const LIGHT_SIGNALS: Record<WaveColor, string> = {
  green: '#0a7a22',
  yellow: '#8a7400',
  cyan: '#007a80',
  magenta: '#a81fa8',
  orange: '#b85c00',
  blue: '#1f5fd0',
  red: '#c62828',
  white: '#222222'
}

/** Colors of one painting of the waves (ruler and signals canvases). */
export interface WavePalette {
  bg: string
  grid: string
  /** trace of a signal without a color of its own; always the `green` of `signals` */
  wave: string
  /** the same trace when its row is selected */
  waveSel: string
  /** band painted over a selected row; translucent */
  selection: string
  divider: string
  group: string
  x: string
  z: string
  u: string
  text: string
  ruler: string
  rulerText: string
  /** tick marks of the ruler */
  tick: string
  /** area after the last simulated time */
  beyond: string
  cursorActive: string
  cursor: string
  /** text of the cursor label, over the color of its cursor */
  cursorText: string
  /** trace color of each name a signal can have chosen */
  signals: Record<WaveColor, string>
}

/** The palette of the wave canvases in each theme. `X`, `Z` and `U` stay red, yellow and orange in both. */
export const WAVE_PALETTES: Record<ThemeName, WavePalette> = {
  dark: {
    bg: '#000000',
    grid: '#1c2a1c',
    wave: DARK_SIGNALS.green,
    waveSel: '#9dffad',
    selection: 'rgba(70,110,180,0.18)',
    divider: '#1b211b',
    group: '#161c26',
    x: '#ff4040',
    z: '#ffd24a',
    u: '#ff7a3d',
    text: '#e8ffe8',
    ruler: '#141414',
    rulerText: '#bdbdbd',
    tick: '#555',
    beyond: '#0b0b0b',
    cursorActive: '#ffe14d',
    cursor: '#4dd8ff',
    cursorText: '#000',
    signals: DARK_SIGNALS
  },
  light: {
    bg: '#ffffff',
    grid: '#e4e4e4',
    wave: LIGHT_SIGNALS.green,
    waveSel: LIGHT_SIGNALS.green,
    selection: 'rgba(31,111,235,0.14)',
    divider: '#eef1ee',
    group: '#e9eef8',
    x: '#d40000',
    z: '#a06a00',
    u: '#c44a00',
    text: '#111111',
    ruler: '#f4f4f4',
    rulerText: '#444444',
    tick: '#999999',
    beyond: '#f0f0f0',
    cursorActive: '#a36a00',
    cursor: '#006f9e',
    cursorText: '#ffffff',
    signals: LIGHT_SIGNALS
  }
}
