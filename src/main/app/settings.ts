/** App preferences stored in userData/settings.json. */
import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

interface Settings {
  lastProject?: string
  /** background color (`#rrggbb`) of the theme the interface used last */
  themeBackground?: string
}

/** Background of the dark theme (`--bg` in the interface's styles.css), for a window opened before any theme was reported. */
const DEFAULT_BACKGROUND = '#1e1f22'
const HEX_COLOR = /^#[0-9a-f]{6}$/i

const settingsPath = () => join(app.getPath('userData'), 'settings.json')

function load(): Settings {
  try {
    return JSON.parse(readFileSync(settingsPath(), 'utf8'))
  } catch {
    return {}
  }
}

function save(s: Settings) {
  try {
    mkdirSync(app.getPath('userData'), { recursive: true })
    writeFileSync(settingsPath(), JSON.stringify(s))
  } catch {
    /* preferences are best effort */
  }
}

export function setLastProject(dir: string) {
  save({ ...load(), lastProject: dir })
}

/** Project to reopen at startup (VHDLSIM_PROJECT overrides it for automated checks). */
export function lastProject(): string | null {
  const p = process.env.VHDLSIM_PROJECT || load().lastProject
  return p && existsSync(p) ? p : null
}

/** Keep `color` as the background of the next window; false (and nothing kept) when it is not a `#rrggbb` color. */
export function setThemeBackground(color: string): boolean {
  if (!HEX_COLOR.test(color)) return false
  const s = load()
  // the interface reports its theme at every start: do not rewrite the file for the same color
  if (s.themeBackground !== color) save({ ...s, themeBackground: color })
  return true
}

/** Background color (`#rrggbb`) to create the window with: the one of the theme used last. */
export function themeBackground(): string {
  const color = load().themeBackground
  return typeof color === 'string' && HEX_COLOR.test(color) ? color : DEFAULT_BACKGROUND
}
