import { describe, it, expect } from 'vitest'
import { fromWaveDo, matchKeyCase, toWaveDo } from '../../src/renderer/src/features/waveform/waveFormat'
import type { WaveItem } from '../../src/renderer/src/features/waveform/waveItems'

/**
 * The same list with every id of a divider or group replaced by "any text": a format file has no
 * ids, so the ones read back are new.
 */
const anyIds = (items: WaveItem[]): unknown[] =>
  items.map((w) => {
    if (w.kind === 'signal') return w
    if (w.kind === 'divider') return { ...w, id: expect.any(String) }
    return { ...w, id: expect.any(String), items: anyIds(w.items) }
  })

const ITEMS: WaveItem[] = [
  { kind: 'signal', key: '/tb/clk', radix: 'bin' },
  { kind: 'divider', id: 'd1', label: 'Clock and reset' },
  { kind: 'signal', key: '/tb/dut/count', radix: 'hex', color: 'cyan', height: 'tall' },
  {
    kind: 'group',
    id: 'g1',
    name: 'Data bus',
    collapsed: false,
    items: [
      { kind: 'signal', key: '/tb/dut/d', radix: 'signed' },
      { kind: 'divider', id: 'd2', label: '' },
      { kind: 'signal', key: '/tb/dut/q', radix: 'ascii', color: 'magenta' }
    ]
  },
  { kind: 'signal', key: '/tb/dut/mem[3]', radix: 'oct' },
  { kind: 'signal', key: '/tb/dut/u', radix: 'unsigned' }
]

describe('toWaveDo', () => {
  it('writes one add wave line per item, between onerror and update', () => {
    expect(toWaveDo(ITEMS)).toBe(
      [
        'onerror {resume}',
        'add wave -noupdate -radix binary /tb/clk',
        'add wave -noupdate -divider {Clock and reset}',
        'add wave -noupdate -radix hexadecimal -color cyan -height 48 /tb/dut/count',
        'add wave -noupdate -group {Data bus} -radix decimal /tb/dut/d',
        'add wave -noupdate -group {Data bus} -divider {}',
        'add wave -noupdate -group {Data bus} -radix ascii -color magenta /tb/dut/q',
        'add wave -noupdate -radix octal {/tb/dut/mem[3]}',
        'add wave -noupdate -radix unsigned /tb/dut/u',
        'update',
        ''
      ].join('\n')
    )
  })

  it('writes an empty list as a file with no add wave', () => {
    expect(toWaveDo([])).toBe('onerror {resume}\nupdate\n')
  })
})

describe('fromWaveDo', () => {
  it('reads back what toWaveDo wrote: signal in hexadecimal, divider with a space, group with two signals', () => {
    const back = fromWaveDo(toWaveDo(ITEMS))
    expect(back.avisos).toEqual([])
    expect(back.items).toEqual(anyIds(ITEMS))
  })

  it('gives distinct ids to the dividers and groups it creates', () => {
    const ids = fromWaveDo(toWaveDo(ITEMS)).items.flatMap((w) => (w.kind === 'group' ? [w.id, ...w.items.flatMap((c) => (c.kind === 'divider' ? [c.id] : []))] : w.kind === 'divider' ? [w.id] : []))
    expect(ids).toHaveLength(3)
    expect(new Set(ids).size).toBe(3)
  })

  it('keeps labels and names that braces cannot hold', () => {
    const items: WaveItem[] = [
      { kind: 'divider', id: 'd1', label: 'open { brace' },
      { kind: 'divider', id: 'd2', label: 'say "hi" \\ [x] $y' },
      { kind: 'group', id: 'g1', name: 'a } b', collapsed: false, items: [{ kind: 'signal', key: '/tb/a', radix: 'bin' }] }
    ]
    expect(fromWaveDo(toWaveDo(items)).items).toEqual(anyIds(items))
  })

  it('reads a ModelSim file: one signal in hex and no warning', () => {
    const text = ['onerror {resume}', 'quietly WaveActivateNextPane {} 0', 'add wave -noupdate -radix hexadecimal /tb/dut/count', 'TreeUpdate [SetDefaultTree]', 'update'].join('\n')
    expect(fromWaveDo(text)).toEqual({ items: [{ kind: 'signal', key: '/tb/dut/count', radix: 'hex' }], avisos: [] })
  })

  it('ignores, without warning, what a format file has besides the list', () => {
    const text = [
      '# a comment',
      '',
      'onerror {resume}',
      'quietly wave cursor active 1',
      'WaveRestoreCursors {{Cursor 1} {100 ns} 0}',
      'configure wave -namecolwidth 150',
      'WaveRestoreZoom {0 ns} {1 us}',
      'TreeUpdate [SetDefaultTree]',
      'update'
    ].join('\r\n')
    expect(fromWaveDo(text)).toEqual({ items: [], avisos: [] })
  })

  it('accepts the short radix names, names in quotes and the dataset prefix', () => {
    const text = ['add wave -radix hex sim:/tb/a', 'add wave -radix bin /tb/b', 'add wave -radix decimal /tb/c', 'add wave -noupdate -group "My group" -radix unsigned /tb/d', 'add wave -divider "Two words"'].join('\n')
    const { items, avisos } = fromWaveDo(text)
    expect(avisos).toEqual([])
    expect(items).toEqual([
      { kind: 'signal', key: '/tb/a', radix: 'hex' },
      { kind: 'signal', key: '/tb/b', radix: 'bin' },
      { kind: 'signal', key: '/tb/c', radix: 'signed' },
      { kind: 'group', id: expect.any(String), name: 'My group', collapsed: false, items: [{ kind: 'signal', key: '/tb/d', radix: 'unsigned' }] },
      { kind: 'divider', id: expect.any(String), label: 'Two words' }
    ])
  })

  it('warns about an unknown line, with its number, and goes on reading', () => {
    const { items, avisos } = fromWaveDo(['onerror {resume}', 'add wave /tb/a', 'foo bar', 'add wave /tb/b'].join('\n'))
    expect(avisos).toEqual(['line 3: unknown command "foo bar", line skipped'])
    expect(items.map((w) => w.kind === 'signal' && w.key)).toEqual(['/tb/a', '/tb/b'])
  })

  it('ignores an unknown option, with or without a value, with a warning', () => {
    const { items, avisos } = fromWaveDo(['add wave -noupdate -format Logic -radix hex /tb/a', 'add wave -noupdate -expand /tb/b', 'configure list -delta none'].join('\n'))
    expect(items).toEqual([
      { kind: 'signal', key: '/tb/a', radix: 'hex' },
      { kind: 'signal', key: '/tb/b', radix: 'bin' }
    ])
    expect(avisos).toEqual(['line 1: option -format ignored', 'line 2: option -expand ignored', 'line 3: unknown command "configure list -delta none", line skipped'])
  })

  it('warns about a value it cannot use and keeps the signal', () => {
    const { items, avisos } = fromWaveDo(['add wave -radix symbolic -color {Medium Orchid} -height tall /tb/a', 'add wave -color GREEN -height 17 /tb/b', 'add wave -height 30 /tb/c'].join('\n'))
    expect(items).toEqual([
      { kind: 'signal', key: '/tb/a', radix: 'bin' },
      { kind: 'signal', key: '/tb/b', radix: 'bin' },
      { kind: 'signal', key: '/tb/c', radix: 'bin', height: 'tall' }
    ])
    expect(avisos).toEqual(['line 1: radix "symbolic" not supported, ignored', 'line 1: color "Medium Orchid" not supported, ignored', 'line 1: height "tall" is not a number, ignored'])
  })

  it('skips a repeated signal, a pattern and a line it cannot split, each with a warning', () => {
    const { items, avisos } = fromWaveDo(['add wave /tb/a', 'add wave /TB/A', 'add wave /tb/*', 'add wave -divider {open', 'add wave -noupdate'].join('\n'))
    expect(items).toEqual([{ kind: 'signal', key: '/tb/a', radix: 'bin' }])
    expect(avisos).toEqual([
      'line 2: signal /TB/A is already in the list, skipped',
      'line 3: pattern "/tb/*" not supported in a format file, skipped',
      'line 4: unclosed {, line skipped',
      'line 5: no signal in this line'
    ])
  })

  it('joins a line continued with a backslash and several signals of one line', () => {
    const { items, avisos } = fromWaveDo(['add wave -noupdate -radix hex \\', '  /tb/a /tb/b', 'bad'].join('\n'))
    expect(items).toEqual([
      { kind: 'signal', key: '/tb/a', radix: 'hex' },
      { kind: 'signal', key: '/tb/b', radix: 'hex' }
    ])
    expect(avisos).toEqual(['line 3: unknown command "bad", line skipped'])
  })

  it('puts the lines of one group together even when they are apart', () => {
    const { items } = fromWaveDo(['add wave -group G /tb/a', 'add wave /tb/b', 'add wave -group G /tb/c'].join('\n'))
    expect(items).toEqual([
      { kind: 'group', id: expect.any(String), name: 'G', collapsed: false, items: [{ kind: 'signal', key: '/tb/a', radix: 'bin' }, { kind: 'signal', key: '/tb/c', radix: 'bin' }] },
      { kind: 'signal', key: '/tb/b', radix: 'bin' }
    ])
  })
})

describe('matchKeyCase', () => {
  it('takes the spelling of the simulation for paths that differ only in case', () => {
    const items: WaveItem[] = [
      { kind: 'signal', key: '/TB/Clk', radix: 'bin' },
      { kind: 'group', id: 'g1', name: 'G', collapsed: false, items: [{ kind: 'signal', key: '/tb/DUT/count', radix: 'hex' }] },
      { kind: 'signal', key: '/tb/Gone', radix: 'bin' }
    ]
    expect(matchKeyCase(items, ['/tb/clk', '/tb/dut/count'])).toEqual([
      { kind: 'signal', key: '/tb/clk', radix: 'bin' },
      { kind: 'group', id: 'g1', name: 'G', collapsed: false, items: [{ kind: 'signal', key: '/tb/dut/count', radix: 'hex' }] },
      { kind: 'signal', key: '/tb/Gone', radix: 'bin' }
    ])
  })
})
