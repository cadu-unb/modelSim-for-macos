import { describe, it, expect } from 'vitest'
import { parseCommand } from '../../src/renderer/src/features/transcript/commands'

const NS = 1e6

describe('parseCommand', () => {
  it('parses simulation commands', () => {
    expect(parseCommand('vsim work.TB_Counter')).toEqual({ kind: 'vsim', entity: 'tb_counter' })
    expect(parseCommand('run')).toEqual({ kind: 'run', mode: 'step' })
    expect(parseCommand('run 250 ns')).toEqual({ kind: 'run', mode: 'step', lengthFs: 250 * NS })
    expect(parseCommand('run -all')).toEqual({ kind: 'run', mode: 'all' })
    expect(parseCommand('vcom')).toEqual({ kind: 'compile' })
  })
  it('parses wave and force commands', () => {
    expect(parseCommand('add wave /tb/uut/*')).toEqual({ kind: 'add-wave', pattern: '/tb/uut/*' })
    expect(parseCommand('add wave')).toEqual({ kind: 'add-wave', pattern: '*' })
    expect(parseCommand('add wave -divider "Clock and reset"')).toEqual({ kind: 'add-divider', label: 'Clock and reset' })
    expect(parseCommand('add wave -divider {Data  bus}')).toEqual({ kind: 'add-divider', label: 'Data  bus' })
    expect(parseCommand('add wave -divider Outputs here')).toEqual({ kind: 'add-divider', label: 'Outputs here' })
    expect(parseCommand('add wave -divider')).toEqual({ kind: 'add-divider', label: '' })
    expect(parseCommand('add wave -group Control clk rst')).toEqual({ kind: 'add-group', name: 'Control', patterns: ['clk', 'rst'] })
    expect(parseCommand('add wave -group "Data bus" /tb/uut/*')).toEqual({ kind: 'add-group', name: 'Data bus', patterns: ['/tb/uut/*'] })
    expect(parseCommand('add wave -group {Data bus} d q')).toEqual({ kind: 'add-group', name: 'Data bus', patterns: ['d', 'q'] })
    expect(parseCommand('delete wave *')).toEqual({ kind: 'delete-wave' })
    expect(parseCommand('radix decimal')).toEqual({ kind: 'radix', radix: 'signed' })
    expect(parseCommand('radix oct')).toEqual({ kind: 'radix', radix: 'oct' })
    expect(parseCommand('radix octal')).toEqual({ kind: 'radix', radix: 'oct' })
    expect(parseCommand('radix ASCII')).toEqual({ kind: 'radix', radix: 'ascii' })
    expect(parseCommand('force')).toEqual({ kind: 'list-forces' })
    expect(parseCommand('force clk 0 0, 1 5 -r 10')).toEqual({ kind: 'force', args: 'clk 0 0, 1 5 -r 10' })
    expect(parseCommand('noforce /top/CLK rst')).toEqual({ kind: 'noforce', names: ['clk', 'rst'] })
    expect(parseCommand('std 93c')).toEqual({ kind: 'std', std: '93c' })
  })
  it('parses the radix and the color of add wave, before the pattern', () => {
    expect(parseCommand('add wave -radix hex -color cyan /tb/*')).toEqual({ kind: 'add-wave', pattern: '/tb/*', radix: 'hex', color: 'cyan' })
    expect(parseCommand('add wave -color Magenta -radix octal clk')).toEqual({ kind: 'add-wave', pattern: 'clk', radix: 'oct', color: 'magenta' })
    expect(parseCommand('add wave -radix ascii')).toEqual({ kind: 'add-wave', pattern: '*', radix: 'ascii' })
    // without options the command has neither key
    expect(Object.keys(parseCommand('add wave clk'))).toEqual(['kind', 'pattern'])
    expect(parseCommand('add wave -radix base7 clk')).toEqual({ error: 'Usage: add wave -radix <bin|oct|hex|unsigned|signed|ascii> <pattern>' })
    expect(parseCommand('add wave -color pink clk')).toEqual({ error: 'Usage: add wave -color <green|yellow|cyan|magenta|orange|blue|red|white> <pattern>' })
    expect(parseCommand('add wave -color')).toEqual({ error: 'Usage: add wave -color <green|yellow|cyan|magenta|orange|blue|red|white> <pattern>' })
    expect(parseCommand('radix base7')).toEqual({ error: 'Usage: radix <bin|oct|hex|unsigned|signed|ascii>' })
  })
  it('parses the commands of the wave format file', () => {
    expect(parseCommand('write format wave wave.do')).toEqual({ kind: 'write-format', path: 'wave.do' })
    expect(parseCommand('write format wave "/tmp/My Waves/a.do"')).toEqual({ kind: 'write-format', path: '/tmp/My Waves/a.do' })
    expect(parseCommand('do wave.do')).toEqual({ kind: 'do', path: 'wave.do' })
    expect(parseCommand('do {sub dir/Wave.DO}')).toEqual({ kind: 'do', path: 'sub dir/Wave.DO' })
    expect(parseCommand('write format wave')).toEqual({ error: 'Usage: write format wave <file.do>' })
    expect(parseCommand('write list x.do')).toEqual({ error: 'Usage: write format wave <file.do>' })
    expect(parseCommand('do run.tcl')).toEqual({ error: 'Usage: do <file.do> (only wave format files are supported)' })
    expect(parseCommand('do')).toEqual({ error: 'Usage: do <file.do> (only wave format files are supported)' })
  })
  it('returns usage errors', () => {
    expect(parseCommand('vsim')).toEqual({ error: 'Usage: vsim <entity>' })
    expect(parseCommand('run soon')).toEqual({ error: 'Invalid time "soon".' })
    expect(parseCommand('add signal x')).toEqual({ error: 'Usage: add wave <pattern>' })
    expect(parseCommand('add wave -group Control')).toEqual({ error: 'Usage: add wave -group <name> <pattern> [<pattern> ...]' })
    expect(parseCommand('add wave -group')).toEqual({ error: 'Usage: add wave -group <name> <pattern> [<pattern> ...]' })
    expect(parseCommand('std 2019')).toEqual({ error: 'Usage: std <08|93c>' })
    expect(parseCommand('frobnicate')).toEqual({ error: 'Unknown command "frobnicate". Type "help".' })
  })
})
