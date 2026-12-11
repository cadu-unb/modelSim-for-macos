import { describe, it, expect } from 'vitest'
import { parseVcd } from '@shared/waveform/vcd'
import { parseVcdAsync } from '../../src/renderer/src/features/waveform/parseVcdAsync'

const SAMPLE = `$timescale 1 ns $end
$scope module tb $end
$var reg 1 ! clk $end
$var reg 4 " bus[3:0] $end
$upscope $end
$enddefinitions $end
#0
0!
b0000 "
#5
1!
b1010 "
#10
0!
`

describe('parseVcdAsync', () => {
  it('runs without a Worker in this environment', () => {
    expect(typeof Worker).toBe('undefined')
  })

  it('gives the same result as parseVcd', async () => {
    const data = await parseVcdAsync(SAMPLE)
    expect(data).toEqual(parseVcd(SAMPLE))
    expect(data.signals.map((s) => s.name)).toEqual(['clk', 'bus'])
    expect(data.endTime).toBe(10)
  })
})
