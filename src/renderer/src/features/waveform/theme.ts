/**
 * Font and names of the signal colors of the wave canvases. The font stack and the colors
 * themselves (one palette per theme) are defined once, in ui/theme.ts; here are only the names a
 * signal can have chosen and the lookup of a name in a palette.
 */
import { WAVE_PALETTES, type WaveColor } from '../../ui/theme'

export { MONO_FONT } from '../../ui/theme'
export type { WaveColor }

/** Color of a signal that has none chosen. */
export const DEFAULT_WAVE_COLOR: WaveColor = 'green'

/** Names of the signal colors, in the order they are listed in menus; every theme has the same ones. */
export const WAVE_COLOR_NAMES = Object.keys(WAVE_PALETTES.dark.signals) as WaveColor[]

/** Tell whether `name` is a signal color. */
export const isWaveColor = (name: string): name is WaveColor => (WAVE_COLOR_NAMES as string[]).includes(name)

/**
 * CSS color of the entry `name` of `palette` (the `signals` of a `WavePalette`); the default
 * color when the name is absent or unknown (e.g. a session file edited by hand).
 */
export const waveColor = (name: string | undefined, palette: Record<WaveColor, string>): string =>
  palette[name !== undefined && isWaveColor(name) ? name : DEFAULT_WAVE_COLOR]
