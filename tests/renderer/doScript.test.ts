import { describe, it, expect } from 'vitest'
import { splitDoScript } from '../../src/renderer/src/features/transcript/doScript'

describe('splitDoScript', () => {
  it('drops comments and blank lines and numbers each command by its line', () => {
    const text = ['# compile and run', '', 'vcom', '   ', '  vsim counter_tb  ', '# then', 'run 200 ns'].join('\n')
    expect(splitDoScript(text)).toEqual([
      { line: 3, text: 'vcom' },
      { line: 5, text: 'vsim counter_tb' },
      { line: 7, text: 'run 200 ns' }
    ])
  })
  it('joins a line ending in a backslash with the next one, numbered where it starts', () => {
    const text = ['echo one', 'add wave -radix hex \\', '  -color cyan \\', '  /tb/count', 'echo two'].join('\n')
    expect(splitDoScript(text)).toEqual([
      { line: 1, text: 'echo one' },
      { line: 2, text: 'add wave -radix hex    -color cyan    /tb/count' },
      { line: 5, text: 'echo two' }
    ])
  })
  it('drops the commands that have nothing to do here', () => {
    const text = [
      'onerror {resume}',
      'quietly WaveActivateNextPane {} 0',
      'vlib work',
      'vmap work work',
      'add wave -noupdate /tb/clk',
      'TreeUpdate [SetDefaultTree]',
      'WaveRestoreCursors {{Cursor 1} {100 ns} 0}',
      'WaveRestoreZoom {0 ns} {1 us}',
      'configure wave -namecolwidth 150',
      'update'
    ].join('\n')
    expect(splitDoScript(text)).toEqual([{ line: 5, text: 'add wave -noupdate /tb/clk' }])
  })
  it('keeps commands that only start like an ignored one, and reads Windows line ends', () => {
    expect(splitDoScript('updates\r\nconfigure list\r\necho hi\r\n')).toEqual([
      { line: 1, text: 'updates' },
      { line: 2, text: 'configure list' },
      { line: 3, text: 'echo hi' }
    ])
  })
})
