import { describe, it, expect } from 'vitest'
import type { MenuAction } from '../../src/shared/contract'
import { formatAccelerator, matchAccelerator, MENU, type KeyStroke } from '../../src/shared/menu'

const key = (k: string, mods: Partial<Omit<KeyStroke, 'key'>> = {}): KeyStroke => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  altKey: false,
  ...mods
})

// A Record forces this list to name every MenuAction exactly once.
const ACTIONS: Record<MenuAction, true> = {
  'new-project': true,
  'open-folder': true,
  'open-file': true,
  'open-vcd': true,
  save: true,
  compile: true,
  run: true,
  'run-all': true,
  restart: true,
  break: true,
  'new-file': true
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
})
