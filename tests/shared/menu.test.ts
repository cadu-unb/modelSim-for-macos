import { describe, it, expect } from 'vitest'
import type { MenuAction } from '../../src/shared/contract'
import { entryForKey, entryToRun, formatAccelerator, matchAccelerator, MENU, type KeyStroke } from '../../src/shared/menu'

const key = (k: string, mods: Partial<Omit<KeyStroke, 'key'>> = {}): KeyStroke => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  altKey: false,
  repeat: false,
  ...mods
})

// A Record forces this list to name every MenuAction exactly once.
const ACTIONS: Record<MenuAction, true> = {
  'new-project': true,
  'open-folder': true,
  'open-file': true,
  'open-vcd': true,
  save: true,
  'compile-selected': true,
  'compile-out-of-date': true,
  'compile-all': true,
  'start-simulation': true,
  run: true,
  'run-all': true,
  restart: true,
  break: true,
  'new-file': true,
  'save-wave-format': true,
  'load-wave-format': true,
  'export-wave-image': true,
  'export-vsim': true,
  'toggle-project': true,
  'toggle-objects': true,
  'toggle-transcript': true,
  'reset-layout': true,
  'maximize-panel': true,
  'theme-dark': true,
  'theme-light': true,
  'theme-system': true
}

describe('formatAccelerator', () => {
  it('writes modifiers by name on linux and win32', () => {
    expect(formatAccelerator('CmdOrCtrl+Shift+N', 'linux')).toBe('Ctrl+Shift+N')
    expect(formatAccelerator('CmdOrCtrl+Shift+N', 'win32')).toBe('Ctrl+Shift+N')
    expect(formatAccelerator('CmdOrCtrl+Alt+O', 'linux')).toBe('Ctrl+Alt+O')
    expect(formatAccelerator('Shift+F9', 'linux')).toBe('Shift+F9')
    expect(formatAccelerator('CmdOrCtrl+=', 'linux')).toBe('Ctrl+=')
  })

  it('writes modifiers as symbols on darwin', () => {
    expect(formatAccelerator('CmdOrCtrl+Shift+N', 'darwin')).toBe('⇧⌘N')
    expect(formatAccelerator('CmdOrCtrl+Alt+O', 'darwin')).toBe('⌥⌘O')
    expect(formatAccelerator('F9', 'darwin')).toBe('F9')
  })
})

describe('matchAccelerator', () => {
  it('accepts Ctrl+B for CmdOrCtrl+B on linux, whatever the letter case', () => {
    expect(matchAccelerator('CmdOrCtrl+B', key('b', { ctrlKey: true }), 'linux')).toBe(true)
    expect(matchAccelerator('CmdOrCtrl+B', key('B', { ctrlKey: true }), 'linux')).toBe(true)
  })

  it('refuses when the modifier is missing or another one is added', () => {
    expect(matchAccelerator('CmdOrCtrl+B', key('b'), 'linux')).toBe(false)
    expect(matchAccelerator('CmdOrCtrl+B', key('b', { metaKey: true }), 'linux')).toBe(false)
    expect(matchAccelerator('CmdOrCtrl+B', key('b', { ctrlKey: true, shiftKey: true }), 'linux')).toBe(false)
    expect(matchAccelerator('CmdOrCtrl+O', key('o', { ctrlKey: true, altKey: true }), 'linux')).toBe(false)
  })

  it('uses Cmd instead of Ctrl on darwin', () => {
    expect(matchAccelerator('CmdOrCtrl+B', key('b', { metaKey: true }), 'darwin')).toBe(true)
    expect(matchAccelerator('CmdOrCtrl+B', key('b', { ctrlKey: true }), 'darwin')).toBe(false)
  })

  it('does not confuse F9 with Shift+F9', () => {
    expect(matchAccelerator('F9', key('F9'), 'linux')).toBe(true)
    expect(matchAccelerator('F9', key('F9', { shiftKey: true }), 'linux')).toBe(false)
    expect(matchAccelerator('Shift+F9', key('F9', { shiftKey: true }), 'linux')).toBe(true)
    expect(matchAccelerator('Shift+F9', key('F9'), 'linux')).toBe(false)
  })

  it('matches punctuation keys', () => {
    expect(matchAccelerator('CmdOrCtrl+.', key('.', { ctrlKey: true }), 'linux')).toBe(true)
    expect(matchAccelerator('CmdOrCtrl+=', key('=', { ctrlKey: true }), 'linux')).toBe(true)
    expect(matchAccelerator('CmdOrCtrl+-', key('-', { ctrlKey: true }), 'linux')).toBe(true)
  })
})

describe('MENU', () => {
  const entries = MENU.flatMap((m) => m.items).filter((i) => !('separator' in i))

  it('lists every MenuAction exactly once', () => {
    const used = entries.flatMap((i) => ('action' in i ? [i.action] : []))
    expect([...used].sort()).toEqual(Object.keys(ACTIONS).sort())
  })

  it('has the five menus in order', () => {
    expect(MENU.map((m) => m.label)).toEqual(['File', 'Compile', 'Simulate', 'View', 'Help'])
  })

  it('gives each accelerator to a single item', () => {
    const accels = entries.flatMap((i) => ('accelerator' in i && i.accelerator ? [i.accelerator] : []))
    expect(new Set(accels).size).toBe(accels.length)
  })

  it('closes the window with CmdOrCtrl+W', () => {
    const close = entries.find((i) => 'label' in i && i.label === 'Close Window')
    expect(close).toMatchObject({ command: 'close', accelerator: 'CmdOrCtrl+W' })
  })
})

describe('entryToRun', () => {
  it('gives the entry of a first key press', () => {
    expect(entryToRun(key('b', { ctrlKey: true }), 'linux')).toMatchObject({ action: 'compile-out-of-date' })
    expect(entryToRun(key('b', { ctrlKey: true, shiftKey: true }), 'linux')).toMatchObject({ action: 'compile-all' })
    expect(entryToRun(key('w', { ctrlKey: true }), 'linux')).toMatchObject({ command: 'close' })
    expect(entryToRun(key('F9', { shiftKey: true }), 'linux')).toMatchObject({ action: 'run-all' })
  })

  it('gives nothing for a key that is no shortcut', () => {
    expect(entryToRun(key('b'), 'linux')).toBeUndefined()
    expect(entryToRun(key('j', { ctrlKey: true }), 'linux')).toBeUndefined()
  })

  it('gives nothing while the key is held down, though the key still belongs to an entry', () => {
    const held = key('b', { ctrlKey: true, repeat: true })
    expect(entryToRun(held, 'linux')).toBeUndefined()
    expect(entryForKey(held, 'linux')).toMatchObject({ action: 'compile-out-of-date' })
    for (const m of MENU)
      for (const i of m.items)
        if (!('separator' in i) && i.accelerator) {
          const parts = i.accelerator.split('+')
          const ev = key(parts[parts.length - 1], { ctrlKey: parts.includes('CmdOrCtrl'), shiftKey: parts.includes('Shift'), altKey: parts.includes('Alt') })
          expect(entryToRun(ev, 'linux')).toBe(i)
          expect(entryToRun({ ...ev, repeat: true }, 'linux')).toBeUndefined()
        }
  })
})
