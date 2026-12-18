import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// handlers.ts imports Electron, which only exists inside the app; the handlers tested here never touch it
vi.mock('electron', () => ({ app: {}, BrowserWindow: {}, clipboard: {}, dialog: {}, ipcMain: {}, Menu: {}, screen: {}, shell: {} }))

import { createHandlers } from '../../src/main/ipc/handlers'

describe('readFileIfExists', () => {
  const handlers = createHandlers(() => null)
  let dir: string

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'vhdlsim-handlers-'))
  })
  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  it('gives the text of a file that exists', async () => {
    const p = join(dir, 'session-top.json')
    writeFileSync(p, '{"version":1}')
    expect(await handlers.readFileIfExists(p)).toBe('{"version":1}')
  })

  it('gives null for a file that does not exist', async () => {
    expect(await handlers.readFileIfExists(join(dir, 'missing.json'))).toBeNull()
    expect(await handlers.readFileIfExists(join(dir, 'no-such-folder', 'missing.json'))).toBeNull()
  })

  it('still fails for any other error', async () => {
    // reading a directory is not "file not found"
    await expect(handlers.readFileIfExists(dir)).rejects.toThrow()
  })
})
