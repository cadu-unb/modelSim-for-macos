/**
 * The application menus, described once: the native menu (macOS) and the in-app menu bar (other
 * platforms) are both built from `MENU`. Pure data and accelerator helpers; nothing here runs an
 * item or knows whether it is enabled.
 */
import type { AppCommand, MenuAction, WindowInfo } from './contract'

type Platform = WindowInfo['platform']

/** A clickable item: either an interface action or a window command, never both. */
export type MenuEntry =
  | { label: string; action: MenuAction; /** Electron accelerator syntax, e.g. 'CmdOrCtrl+Shift+N' */ accelerator?: string }
  | { label: string; command: AppCommand; accelerator?: string }

export type MenuItemSpec = MenuEntry | { separator: true }

export interface MenuSpec {
  label: string
  items: MenuItemSpec[]
}

/** The subset of a DOM KeyboardEvent that accelerator matching needs. */
export interface KeyStroke {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
  /** true for the events the system generates while the key is held down */
  repeat: boolean
}

export const MENU: MenuSpec[] = [
  {
    label: 'File',
    items: [
      { label: 'New Project…', action: 'new-project', accelerator: 'CmdOrCtrl+Shift+N' },
      { label: 'Open Project Folder…', action: 'open-folder', accelerator: 'CmdOrCtrl+O' },
      { label: 'Add VHDL File to Project…', action: 'open-file', accelerator: 'CmdOrCtrl+Alt+O' },
      { label: 'New VHDL File…', action: 'new-file', accelerator: 'CmdOrCtrl+N' },
      { label: 'Save', action: 'save', accelerator: 'CmdOrCtrl+S' },
      { separator: true },
      { label: 'Open Waveform (VCD)…', action: 'open-vcd', accelerator: 'CmdOrCtrl+Shift+O' },
      { label: 'Save Wave Format…', action: 'save-wave-format' },
      { label: 'Load Wave Format…', action: 'load-wave-format' },
      { label: 'Export Wave Image…', action: 'export-wave-image' },
      { label: 'Export to vibesim (.vsim)…', action: 'export-vsim' },
      { separator: true },
      { label: 'Close Window', command: 'close', accelerator: 'CmdOrCtrl+W' }
    ]
  },
  {
    label: 'Compile',
    items: [
      { label: 'Compile Selected', action: 'compile-selected' },
      { label: 'Compile Out-of-Date', action: 'compile-out-of-date', accelerator: 'CmdOrCtrl+B' },
      { label: 'Compile All', action: 'compile-all', accelerator: 'CmdOrCtrl+Shift+B' }
    ]
  },
  {
    label: 'Simulate',
    items: [
      { label: 'Start Simulation…', action: 'start-simulation' },
      { separator: true },
      { label: 'Run (run length)', action: 'run', accelerator: 'F9' },
      { label: 'Run -All', action: 'run-all', accelerator: 'Shift+F9' },
      { label: 'Break', action: 'break', accelerator: 'CmdOrCtrl+.' },
      { label: 'Restart', action: 'restart', accelerator: 'CmdOrCtrl+R' }
    ]
  },
  {
    label: 'View',
    items: [
      // the three panels of the window: the item shows or hides the panel, and is marked while it is shown
      { label: 'Project', action: 'toggle-project' },
      { label: 'Objects', action: 'toggle-objects' },
      { label: 'Transcript', action: 'toggle-transcript' },
      { label: 'Reset Layout', action: 'reset-layout' },
      // acts on the panel that has the keyboard focus, or on the center (editor and wave)
      { label: 'Maximize Active Panel', action: 'maximize-panel', accelerator: 'CmdOrCtrl+Shift+M' },
      { separator: true },
      // the color theme: the item of the one chosen is marked
      { label: 'Theme: Dark', action: 'theme-dark' },
      { label: 'Theme: Light', action: 'theme-light' },
      { label: 'Theme: System', action: 'theme-system' },
      { separator: true },
      { label: 'Toggle Full Screen', command: 'toggle-fullscreen', accelerator: 'F11' },
      { label: 'Zoom In', command: 'zoom-in', accelerator: 'CmdOrCtrl+=' },
      { label: 'Zoom Out', command: 'zoom-out', accelerator: 'CmdOrCtrl+-' },
      { label: 'Actual Size', command: 'zoom-reset', accelerator: 'CmdOrCtrl+0' },
      { separator: true },
      { label: 'Toggle Developer Tools', command: 'toggle-devtools', accelerator: 'CmdOrCtrl+Shift+I' }
    ]
  },
  {
    label: 'Help',
    items: [{ label: 'GHDL Documentation', command: 'open-ghdl-docs' }]
  }
]

interface ParsedAccelerator {
  /** the platform's main modifier: Cmd on macOS, Ctrl elsewhere */
  primary: boolean
  shift: boolean
  alt: boolean
  key: string
}

// No accelerator in MENU uses '+' as its key, so a plain split is enough.
function parseAccelerator(accel: string): ParsedAccelerator {
  const parts = accel.split('+')
  const mods = parts.slice(0, -1)
  return { primary: mods.includes('CmdOrCtrl'), shift: mods.includes('Shift'), alt: mods.includes('Alt'), key: parts[parts.length - 1] }
}

/**
 * Format an accelerator the way the platform shows it.
 * `'CmdOrCtrl+Shift+N'` → `'Ctrl+Shift+N'` on linux/win32 and `'⇧⌘N'` on darwin.
 */
export function formatAccelerator(accel: string, platform: Platform): string {
  const a = parseAccelerator(accel)
  if (platform === 'darwin') return (a.alt ? '⌥' : '') + (a.shift ? '⇧' : '') + (a.primary ? '⌘' : '') + a.key
  return [a.primary && 'Ctrl', a.shift && 'Shift', a.alt && 'Alt', a.key].filter(Boolean).join('+')
}

/**
 * Tell whether a key event is exactly the accelerator: same key and same set of modifiers
 * (an extra modifier is a mismatch, so `F9` does not match Shift+F9).
 */
export function matchAccelerator(accel: string, ev: KeyStroke, platform: Platform): boolean {
  const a = parseAccelerator(accel)
  const mac = platform === 'darwin'
  return (
    ev.key.toLowerCase() === a.key.toLowerCase() &&
    ev.metaKey === (mac && a.primary) &&
    ev.ctrlKey === (!mac && a.primary) &&
    ev.shiftKey === a.shift &&
    ev.altKey === a.alt
  )
}

/** Find the MENU entry whose accelerator is this key event, whether the key is held down or not. */
export function entryForKey(ev: KeyStroke, platform: Platform): MenuEntry | undefined {
  return MENU.flatMap((m) => m.items).find(
    (it): it is MenuEntry => !('separator' in it) && !!it.accelerator && matchAccelerator(it.accelerator, ev, platform)
  )
}

/**
 * Find the MENU entry a key event runs. A held key runs nothing: only the first press counts,
 * so keeping a shortcut down does not repeat its action.
 */
export function entryToRun(ev: KeyStroke, platform: Platform): MenuEntry | undefined {
  return ev.repeat ? undefined : entryForKey(ev, platform)
}
