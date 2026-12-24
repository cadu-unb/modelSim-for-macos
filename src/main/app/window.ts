/** The single application window and the channel used to push events to it. */
import { BrowserWindow, screen, shell } from 'electron'
import { join } from 'node:path'
import { EVENTS, PERF_ENV, type AppCommand, type LogKind, type MenuAction, type WindowInfo } from '@shared/contract'
import { themeBackground } from './settings'
import { initialWindowSize } from './windowSize'

const DESIRED_SIZE = { width: 1500, height: 940 }
const MIN_SIZE = { width: 900, height: 600 }

// VHDLSIM_NATIVE_FRAME=1 is the escape hatch: it keeps the system frame on every platform, in
// case a frameless window misbehaves (e.g. resizing by the edges under WSLg).
const nativeFrame = process.env.VHDLSIM_NATIVE_FRAME === '1'
const isMac = process.platform === 'darwin'
/** True when the window has no system frame and the interface draws its own controls. */
const customFrame = !isMac && !nativeFrame

let win: BrowserWindow | null = null

export function mainWindow(): BrowserWindow | null {
  return win
}

export function createWindow(): BrowserWindow {
  const size = initialWindowSize(
    DESIRED_SIZE,
    screen.getAllDisplays().map((d) => d.workAreaSize),
    MIN_SIZE
  )
  win = new BrowserWindow({
    ...size,
    minWidth: MIN_SIZE.width,
    minHeight: MIN_SIZE.height,
    title: 'VHDL Sim',
    // what shows until the page paints: the theme used last, so that opening does not flash another one
    backgroundColor: themeBackground(),
    // 'hiddenInset' only exists on macOS; elsewhere the frame is removed altogether
    ...(isMac && !nativeFrame ? { titleBarStyle: 'hiddenInset' as const } : {}),
    ...(customFrame ? { frame: false } : {}),
    webPreferences: { preload: join(__dirname, '../preload/index.js'), sandbox: false, contextIsolation: true }
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
  win.on('maximize', () => win?.webContents.send(EVENTS.windowState, true))
  win.on('unmaximize', () => win?.webContents.send(EVENTS.windowState, false))
  win.on('closed', () => (win = null))
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else win.loadFile(join(__dirname, '../renderer/index.html'))
  return win
}

/**
 * Describe the window to the interface: platform, who draws the frame, whether it is maximized
 * and whether time measurement is on.
 */
export function windowInfo(): WindowInfo {
  const platform = isMac ? 'darwin' : process.platform === 'win32' ? 'win32' : 'linux'
  return { platform, customFrame, maximized: win?.isMaximized() ?? false, perf: process.env[PERF_ENV] === '1' }
}

/** The commands of `AppCommand` that act on the window frame itself. */
export type WindowCommand = Extract<AppCommand, 'minimize' | 'toggle-maximize' | 'close'>

/** Run a window control requested by the interface's title bar or by a menu item. */
export function appCommand(cmd: WindowCommand) {
  if (!win) return
  switch (cmd) {
    case 'minimize':
      return win.minimize()
    case 'toggle-maximize':
      return win.isMaximized() ? win.unmaximize() : win.maximize()
    case 'close':
      return win.close()
  }
}

/** Push a Transcript line to the interface. */
export function sendLog(kind: LogKind, text: string) {
  win?.webContents.send(EVENTS.log, kind, text)
}

/** Forward a native menu click to the interface. */
export function sendMenu(action: MenuAction) {
  win?.webContents.send(EVENTS.menu, action)
}
