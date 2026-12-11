import { describe, it, expect } from 'vitest'
import { mkdtempSync, cpSync, existsSync, readFileSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compileFiles } from '../../src/main/ghdl/compile'
import { parseDiagnostics } from '../../src/main/ghdl/diagnostics'
import type { LogFn } from '../../src/main/ghdl/process'
import { simulate } from '../../src/main/ghdl/simulate'
import { findGhdl } from '../../src/main/ghdl/toolchain'
import { PERF_ENV } from '@shared/contract'
import { parseVcd } from '@shared/waveform/vcd'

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

  it('reports syntax errors with file and line', async () => {
    const bad = join(dir, 'counter.vhd')
    const { writeFileSync } = await import('node:fs')
    writeFileSync(bad, readFileSync(bad, 'utf8').replace('cnt <= cnt + 1;', 'cnt <= cnt + 1'))
    const r = await compileFiles(dir, [bad], '08', log)
    expect(r.ok).toBe(false)
    expect(r.diagnostics[0]).toMatchObject({ file: bad, line: 25, severity: 'error' })
  })
})
