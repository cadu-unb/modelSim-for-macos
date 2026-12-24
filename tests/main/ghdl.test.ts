import { describe, it, expect } from 'vitest'
import { mkdirSync, mkdtempSync, cpSync, existsSync, readFileSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compileFiles } from '../../src/main/ghdl/compile'
import { parseDiagnostics } from '../../src/main/ghdl/diagnostics'
import { forceWrapper } from '../../src/main/ghdl/forceWrapper'
import type { LogFn } from '../../src/main/ghdl/process'
import { simulate } from '../../src/main/ghdl/simulate'
import { synthesize } from '../../src/main/ghdl/synth'
import { findGhdl } from '../../src/main/ghdl/toolchain'
import { PERF_ENV } from '@shared/contract'
import { translateSynthesized } from '@shared/vsim/synthesized'
import { FORCE_TB, parseForce, type ForceCmd } from '@shared/simulation/force'
import { parseVcd, valueAt } from '@shared/waveform/vcd'

describe('parseDiagnostics', () => {
  it('parses errors and warnings with spaces in the path', () => {
    const out = [
      '/Users/a b/my proj/counter_tb.vhd:16:21:error: unit "counter" not found in library "work"',
      '  dut : entity work.counter',
      '/Users/a b/my proj/x.vhd:3:1:warning: declaration of "s" hides signal "s" [-Whide]',
      '/opt/ghdl/bin/ghdl:error: compilation error'
    ].join('\n')
    expect(parseDiagnostics(out)).toEqual([
      { file: '/Users/a b/my proj/counter_tb.vhd', line: 16, col: 21, severity: 'error', message: 'unit "counter" not found in library "work"' },
      { file: '/Users/a b/my proj/x.vhd', line: 3, col: 1, severity: 'warning', message: 'declaration of "s" hides signal "s" [-Whide]' }
    ])
  })
})

const ghdl = findGhdl()
describe.skipIf(!ghdl)('GHDL integration', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vhdl sim '))
  cpSync(join(__dirname, '../../examples/counter'), dir, { recursive: true })
  const logs: string[] = []
  const log: LogFn = (_k, t) => logs.push(t)

  it('compiles files given in the wrong order', async () => {
    const files = [join(dir, 'counter_tb.vhd'), join(dir, 'counter.vhd')]
    const r = await compileFiles(dir, files, '08', log)
    expect(r.diagnostics.filter((d) => d.severity === 'error')).toEqual([])
    expect(r.ok).toBe(true)
  })

  it('simulates to a stop time and writes a VCD with internal signals', async () => {
    const r = await simulate(dir, 'counter_tb', 100_000_000, '08', log)
    expect(r.ok).toBe(true)
    expect(existsSync(r.vcdPath!)).toBe(true)
    const d = parseVcd(readFileSync(r.vcdPath!, 'utf8'))
    const names = d.signals.map((s) => s.scope.concat(s.name).join('.'))
    expect(names).toContain('counter_tb.count')
    expect(names).toContain('counter_tb.dut.cnt')
    expect(d.endTime * d.timescaleFs).toBeLessThanOrEqual(100_000_000)
  })

  it('runs "all" until the testbench stops by itself', async () => {
    const r = await simulate(dir, 'counter_tb', 'all', '08', log)
    expect(r.ok).toBe(true)
    expect(logs.join('\n')).toMatch(/Simulation finished/)
  })

  it('logs perf lines only with time measurement on', async () => {
    const files = [join(dir, 'counter.vhd'), join(dir, 'counter_tb.vhd')]
    const perfLines = async () => {
      logs.length = 0
      await compileFiles(dir, files, '08', log)
      await simulate(dir, 'counter_tb', 1_000_000_000, '08', log)
      return logs.filter((l) => l.startsWith('perf:'))
    }
    expect(await perfLines()).toEqual([])
    process.env[PERF_ENV] = '1'
    try {
      const lines = await perfLines()
      expect(lines).toHaveLength(2)
      expect(lines[0]).toMatch(/^perf: compile [\d.]+ ms \(2 files\)$/)
      expect(lines[1]).toMatch(/^perf: elaborate [\d.]+ ms · run [\d.]+ ms$/)
    } finally {
      delete process.env[PERF_ENV]
    }
  })

  it('does not elaborate again when only the stop time changes', async () => {
    const exe = join(dir, '.vhdlsim', 'work-08', 'counter_tb.sim')
    const first = await simulate(dir, 'counter_tb', 100_000_000, '08', log)
    const elaboratedAt = statSync(exe).mtimeMs
    logs.length = 0
    const second = await simulate(dir, 'counter_tb', 200_000_000, '08', log)
    expect(first.ok).toBe(true)
    expect(second.ok).toBe(true)
    expect(statSync(exe).mtimeMs).toBe(elaboratedAt)
    expect(logs.slice(0, 2)).toEqual(['vsim work.counter_tb', 'run 200 ns'])
  })

  it('elaborates again after a new compilation', async () => {
    const exe = join(dir, '.vhdlsim', 'work-08', 'counter_tb.sim')
    const before = statSync(exe).mtimeMs
    const c = await compileFiles(dir, [join(dir, 'counter.vhd'), join(dir, 'counter_tb.vhd')], '08', log)
    expect(c.ok).toBe(true)
    const r = await simulate(dir, 'counter_tb', 100_000_000, '08', log)
    expect(r.ok).toBe(true)
    expect(statSync(exe).mtimeMs).not.toBe(before)
  })

  describe('compile modes', () => {
    const design = join(dir, 'counter.vhd')
    const tb = join(dir, 'counter_tb.vhd')
    /** Rewrite `file` with one more comment line and a modification time that is surely new. */
    const change = (file: string) => {
      writeFileSync(file, readFileSync(file, 'utf8') + '-- changed\n')
      const later = new Date(statSync(file).mtimeMs + 5000)
      utimesSync(file, later, later)
    }

    it('analyses nothing in out-of-date mode when no file changed', async () => {
      const all = await compileFiles(dir, [tb, design], '08', log)
      expect(all.ok).toBe(true)
      expect(all.compiled).toEqual([design, tb])
      logs.length = 0
      const r = await compileFiles(dir, [tb, design], '08', log, 'out-of-date')
      expect(r).toEqual({ ok: true, diagnostics: [], failed: [], compiled: [] })
      expect(logs).toEqual(['Nothing to compile.'])
    })

    it('analyses only the testbench in out-of-date mode when only it changed', async () => {
      change(tb)
      logs.length = 0
      const r = await compileFiles(dir, [tb, design], '08', log, 'out-of-date')
      expect(r.ok).toBe(true)
      expect(r.compiled).toEqual([tb])
      expect(logs.filter((l) => l.startsWith('vcom '))).toEqual(['vcom counter_tb.vhd'])
      expect(logs).toContain('Compile finished: 1 file(s), Errors: 0, Warnings: 0')
    })

    it('analyses the changed design file and the testbench after it in out-of-date mode', async () => {
      change(design)
      const r = await compileFiles(dir, [tb, design], '08', log, 'out-of-date')
      expect(r.ok).toBe(true)
      expect(r.compiled).toEqual([design, tb])
    })

    it('keeps the results of the other files in selected mode', async () => {
      const marker = join(dir, '.vhdlsim', 'work-08', 'kept.txt')
      writeFileSync(marker, 'the work directory is not wiped')
      const r = await compileFiles(dir, [tb], '08', log, 'selected')
      expect(r.ok).toBe(true)
      expect(r.compiled).toEqual([tb])
      expect(existsSync(marker)).toBe(true)
      // the counter entity, analysed before, is still in the library: the testbench elaborates and runs
      const s = await simulate(dir, 'counter_tb', 100_000_000, '08', log)
      expect(s.ok).toBe(true)
    })

    it('makes the files after a selected one out of date, so the next out-of-date compile redoes them', async () => {
      const selected = await compileFiles(dir, [design], '08', log, 'selected')
      expect(selected.compiled).toEqual([design])
      const r = await compileFiles(dir, [tb, design], '08', log, 'out-of-date')
      expect(r.compiled).toEqual([tb])
      const s = await simulate(dir, 'counter_tb', 100_000_000, '08', log)
      expect(s.ok).toBe(true)
    })

    it('wipes a work directory left by an earlier session on the first out-of-date compile', async () => {
      const old = mkdtempSync(join(tmpdir(), 'vhdl sim old '))
      cpSync(join(__dirname, '../../examples/counter'), old, { recursive: true })
      const leftover = join(old, '.vhdlsim', 'work-08', 'leftover.txt')
      mkdirSync(join(old, '.vhdlsim', 'work-08'), { recursive: true })
      writeFileSync(leftover, 'from an earlier session')
      const r = await compileFiles(old, [join(old, 'counter_tb.vhd'), join(old, 'counter.vhd')], '08', log, 'out-of-date')
      expect(r.ok).toBe(true)
      expect(r.compiled).toHaveLength(2)
      expect(existsSync(leftover)).toBe(false)
    })

    it('behaves as "all" in any mode when the work directory does not exist', async () => {
      const fresh = mkdtempSync(join(tmpdir(), 'vhdl sim fresh '))
      cpSync(join(__dirname, '../../examples/counter'), fresh, { recursive: true })
      const r = await compileFiles(fresh, [join(fresh, 'counter_tb.vhd'), join(fresh, 'counter.vhd')], '08', log, 'out-of-date')
      expect(r.ok).toBe(true)
      expect(r.compiled).toEqual([join(fresh, 'counter.vhd'), join(fresh, 'counter_tb.vhd')])
    })
  })

  it('reports syntax errors with file and line', async () => {
    const bad = join(dir, 'counter.vhd')
    writeFileSync(bad, readFileSync(bad, 'utf8').replace('cnt <= cnt + 1;', 'cnt <= cnt + 1'))
    const r = await compileFiles(dir, [bad], '08', log)
    expect(r.ok).toBe(false)
    expect(r.diagnostics[0]).toMatchObject({ file: bad, line: 25, severity: 'error' })
  })
})

describe.skipIf(!ghdl)('architecture choice (GHDL integration)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vhdlsim-arch-'))
  const file = join(dir, 'two.vhd')
  const src = [
    'library ieee;',
    'use ieee.std_logic_1164.all;',
    '',
    'entity two is',
    "  port (d : in std_logic := '0'; q : out std_logic);",
    'end entity two;',
    '',
    'architecture pass of two is',
    'begin',
    '  q <= d;',
    'end architecture pass;',
    '',
    'architecture inv of two is',
    'begin',
    '  q <= not d;',
    'end architecture inv;',
    ''
  ].join('\n')
  writeFileSync(file, src)
  const logs: string[] = []
  const log: LogFn = (_k, t) => logs.push(t)
  const exe = (arch: string) => join(dir, '.vhdlsim', 'work-08', `two-${arch}.sim`)
  /** value of the signal `path` (scope and name joined by dots) at the end of the run */
  const lastValue = (vcdPath: string, path: string) => {
    const d = parseVcd(readFileSync(vcdPath, 'utf8'))
    const sig = d.signals.find((s) => s.scope.concat(s.name).join('.') === path)!
    return valueAt(sig, d.endTime)
  }

  it('simulates the architecture asked for, each one with its own waves', async () => {
    const c = await compileFiles(dir, [file], '08', log)
    expect(c.ok).toBe(true)
    const pass = await simulate(dir, 'two', 10_000_000, '08', log, undefined, 'pass')
    const inv = await simulate(dir, 'two', 10_000_000, '08', log, undefined, 'inv')
    expect(pass.ok && inv.ok).toBe(true)
    expect(pass.vcdPath).toMatch(/two-pass\.vcd$/)
    expect(inv.vcdPath).toMatch(/two-inv\.vcd$/)
    expect(lastValue(pass.vcdPath!, 'two.q')).toBe('0')
    expect(lastValue(inv.vcdPath!, 'two.q')).toBe('1')
    expect(logs).toContain('vsim work.two(pass)')
    expect(logs).toContain('vsim work.two(inv)')
  })

  it('elaborates again when the architecture changes, not when only the stop time does', async () => {
    await simulate(dir, 'two', 10_000_000, '08', log, undefined, 'pass')
    const elaboratedAt = statSync(exe('pass')).mtimeMs
    await simulate(dir, 'two', 20_000_000, '08', log, undefined, 'pass')
    expect(statSync(exe('pass')).mtimeMs).toBe(elaboratedAt)
    await simulate(dir, 'two', 10_000_000, '08', log, undefined, 'inv')
    await simulate(dir, 'two', 10_000_000, '08', log, undefined, 'pass')
    expect(statSync(exe('pass')).mtimeMs).not.toBe(elaboratedAt)
  })

  it('instantiates the chosen architecture in the force testbench', async () => {
    const forces = [parseForce('d 1', 0) as ForceCmd]
    expect(forceWrapper(src, 'two', forces, 'inv')).toContain('entity work.two(inv)')
    expect(forceWrapper(src, 'two', forces)).toContain('entity work.two\n')
    const inv = await simulate(dir, 'two', 10_000_000, '08', log, forceWrapper(src, 'two', forces, 'inv'), 'inv')
    const pass = await simulate(dir, 'two', 10_000_000, '08', log, forceWrapper(src, 'two', forces, 'pass'), 'pass')
    expect(inv.ok && pass.ok).toBe(true)
    expect(lastValue(inv.vcdPath!, `${FORCE_TB}.dut.q`)).toBe('0')
    expect(lastValue(pass.vcdPath!, `${FORCE_TB}.dut.q`)).toBe('1')
  })
})

describe.skipIf(!ghdl)('synthesis (GHDL integration)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vhdlsim-synth-'))
  cpSync(join(__dirname, '../../examples/counter'), dir, { recursive: true })
  const logs: string[] = []
  const log: LogFn = (kind, t) => logs.push(`${kind}: ${t}`)

  it('refuses a project that was not compiled', async () => {
    // not `dir`: the copied example may bring a work library along
    expect(await synthesize(mkdtempSync(join(tmpdir(), 'vhdlsim-synth-')), 'counter', '08', log)).toEqual({ ok: false })
    expect(logs.join('\n')).toMatch(/err: \*\* Error: work library is empty/)
  })

  it('returns the synthesized VHDL of a compiled entity', async () => {
    expect((await compileFiles(dir, [join(dir, 'counter.vhd'), join(dir, 'counter_tb.vhd')], '08', log)).ok).toBe(true)
    const r = await synthesize(dir, 'counter', '08', log)
    expect(r.ok).toBe(true)
    expect(r.vhdl).toContain('entity counter')
    // only the VHDL: messages stay out of the text
    expect(r.vhdl).toMatch(/^library ieee;/)
    const { project, problems } = translateSynthesized(r.vhdl!, 'counter')
    expect(problems).toEqual([])
    expect(project!.main).toBe('counter')
  })

  it('fails for an entity that does not exist and sends the GHDL message to the log', async () => {
    logs.length = 0
    expect(await synthesize(dir, 'nope', '08', log)).toEqual({ ok: false })
    expect(logs.join('\n')).toMatch(/err: .*cannot find entity or configuration nope/)
  })
})
