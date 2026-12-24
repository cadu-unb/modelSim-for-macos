/**
 * Fonts and signal colors of the wave canvases. The font stack itself is defined once, in
 * ui/theme.ts, and only re-exported here; the other colors of the painting stay in draw.ts.
 */
export { MONO_FONT } from '../../ui/theme'

/** Colors a signal can be drawn in, by name. All of them are readable on the black background of the wave. */
export const WAVE_COLORS = {
  green: '#3fe05a',
  yellow: '#f5e663',
  cyan: '#40e0e0',
  magenta: '#ff6bff',
  orange: '#ffa64d',
  blue: '#6ea8ff',
  red: '#ff6b6b',
  white: '#f2f2f2'
} as const

/** Name of a color of the palette. */
export type WaveColor = keyof typeof WAVE_COLORS

/** Color of a signal that has none chosen. */
export const DEFAULT_WAVE_COLOR: WaveColor = 'green'

/** Names of the palette, in the order they are listed in menus. */
export const WAVE_COLOR_NAMES = Object.keys(WAVE_COLORS) as WaveColor[]

/** Tell whether `name` is a color of the palette. */
export const isWaveColor = (name: string): name is WaveColor => Object.hasOwn(WAVE_COLORS, name)

/**
 * CSS color of the entry `name` of `palette` (the colors of the screen unless another is given);
 * the default color when the name is absent or unknown (e.g. a session file edited by hand).
 */
export const waveColor = (name?: string, palette: Record<WaveColor, string> = WAVE_COLORS): string =>
  palette[name !== undefined && isWaveColor(name) ? name : DEFAULT_WAVE_COLOR]
