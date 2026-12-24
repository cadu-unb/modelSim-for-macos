import { describe, it, expect } from 'vitest'
import { cpSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compileFiles } from '../../src/main/ghdl/compile'
import { listLibrary, parseLibraryListing } from '../../src/main/ghdl/library'
import { findGhdl } from '../../src/main/ghdl/toolchain'

describe('parseLibraryListing', () => {
  it('reads one unit per line and skips the header', () => {
    const text = ['# Library work', '# Directory: w/', 'entity counter', 'architecture rtl of counter', 'package p'].join('\n')
    expect(parseLibraryListing(text)).toEqual([
      { kind: 'entity', name: 'counter' },
      { kind: 'architecture', name: 'rtl', of: 'counter' },
      { kind: 'package', name: 'p' }
    ])
  })

  it('reads package bodies and configurations, lower-casing the names', () => {
    const text = 'package body P\r\nconfiguration Cfg of Counter\n\nsomething else\n'
    expect(parseLibraryListing(text)).toEqual([
      { kind: 'package body', name: 'p' },
      { kind: 'configuration', name: 'cfg', of: 'counter' }
    ])
  })

  it('gives an empty list for an empty listing', () => {
    expect(parseLibraryListing('')).toEqual([])
    expect(parseLibraryListing('# Library work\n# Directory: w/\n')).toEqual([])
  })
})

describe.skipIf(!findGhdl())('listLibrary (GHDL integration)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vhdlsim-library-'))
  // only the sources: a work library left in the example by a run of the app must not come along
  for (const f of ['counter.vhd', 'counter_tb.vhd']) cpSync(join(__dirname, '../../examples/counter', f), join(dir, f))

  it('gives an empty list before anything is compiled', async () => {
    expect(await listLibrary(dir, '08')).toEqual([])
  })

  it('lists the entities of the compiled example with their architectures', async () => {
    const c = await compileFiles(dir, [join(dir, 'counter.vhd'), join(dir, 'counter_tb.vhd')], '08', () => {})
    expect(c.ok).toBe(true)
    const units = await listLibrary(dir, '08')
    expect(units).toContainEqual({ kind: 'entity', name: 'counter' })
    expect(units).toContainEqual({ kind: 'architecture', name: 'rtl', of: 'counter' })
    expect(units).toContainEqual({ kind: 'entity', name: 'counter_tb' })
    expect(units).toContainEqual({ kind: 'architecture', name: 'sim', of: 'counter_tb' })
    expect(units).toHaveLength(4)
  })
})
