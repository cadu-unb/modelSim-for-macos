/**
 * Native application menu (macOS only) and the commands a menu item can run in the main process.
 * The menus come from shared/menu.ts; other platforms have no native menu because the interface
 * draws its own menu bar and handles the shortcuts.
 */
import { Menu, shell } from 'electron'
import type { AppCommand } from '@shared/contract'
import { MENU, type MenuItemSpec } from '@shared/menu'
import { appCommand, mainWindow, sendMenu } from './window'

const GHDL_DOCS_URL = 'https://ghdl.github.io/ghdl/'
/** Same step as Electron's own zoom roles. */
const ZOOM_STEP = 0.5

/** Run a command requested by a menu item or by the title bar. */
export function runAppCommand(cmd: AppCommand) {
  const win = mainWindow()
  const wc = win?.webContents
  switch (cmd) {
    case 'toggle-fullscreen':
      return win?.setFullScreen(!win.isFullScreen())
    case 'zoom-in':
      return wc?.setZoomLevel(wc.getZoomLevel() + ZOOM_STEP)
    case 'zoom-out':
      return wc?.setZoomLevel(wc.getZoomLevel() - ZOOM_STEP)
    case 'zoom-reset':
      return wc?.setZoomLevel(0)
    case 'toggle-devtools':
      return wc?.toggleDevTools()
    case 'open-ghdl-docs':
      return void shell.openExternal(GHDL_DOCS_URL)
    default:
      return appCommand(cmd)
  }
}

function nativeItem(item: MenuItemSpec): Electron.MenuItemConstructorOptions {
  if ('separator' in item) return { type: 'separator' }
  // the role keeps the system's own label and shortcut (⌘W) for closing the window
  if ('command' in item && item.command === 'close') return { role: 'close' }
  const click = 'action' in item ? () => sendMenu(item.action) : () => runAppCommand(item.command)
  return { label: item.label, ...(item.accelerator ? { accelerator: item.accelerator } : {}), click }
}

/** Install the native menu on macOS; remove it everywhere else. */
export function buildMenu() {
  if (process.platform !== 'darwin') {
    Menu.setApplicationMenu(null)
    return
  }
  const tpl: Electron.MenuItemConstructorOptions[] = [{ role: 'appMenu' }]
  for (const menu of MENU) {
    const isHelp = menu.label === 'Help'
    // system menus keep their usual macOS places: Edit after File, Window before Help
    if (isHelp) tpl.push({ role: 'windowMenu' })
    tpl.push({ label: menu.label, ...(isHelp ? { role: 'help' as const } : {}), submenu: menu.items.map(nativeItem) })
    if (menu.label === 'File') tpl.push({ role: 'editMenu' })
  }
  Menu.setApplicationMenu(Menu.buildFromTemplate(tpl))
}
