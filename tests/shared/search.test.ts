import { describe, it, expect } from 'vitest'
import { findEdge, findValue, valueBits } from '@shared/waveform/search'
import type { VcdSignal } from '@shared/waveform/vcd'

const sig = (width: number, changes: [number, string][], kind = 'reg'): VcdSignal => ({
  id: 's',
  name: 's',
  scope: ['tb'],
  width,
  kind,
  changes: changes.map(([t, v]) => ({ t, v }))
})
const clk = sig(1, [[0, '0'], [5, '1'], [10, '0'], [15, '1'], [20, '0']])
const bus = sig(4, [[0, 'uuuu'], [10, '0011'], [20, '1010'], [30, '0001'], [40, '1010'], [50, '1x10']])

describe('findEdge', () => {
  it('any stops at every change, in both directions', () => {
    expect(findEdge(clk, 5, 1, 'any')).toBe(10)
    expect(findEdge(clk, 7, 1, 'any')).toBe(10)
    expect(findEdge(clk, 10, -1, 'any')).toBe(5)
    expect(findEdge(clk, 7, -1, 'any')).toBe(5)
    expect(findEdge(bus, 10, 1, 'any')).toBe(20)
  })
  it('rising ignores the falling edges', () => {
    expect(findEdge(clk, 5, 1, 'rising')).toBe(15)
    expect(findEdge(clk, 0, 1, 'rising')).toBe(5)
    expect(findEdge(clk, 6, 1, 'falling')).toBe(10)
    expect(findEdge(clk, 10, 1, 'falling')).toBe(20)
  })
  it('dir = -1 gives the previous edge', () => {
    expect(findEdge(clk, 15, -1, 'rising')).toBe(5)
    expect(findEdge(clk, 20, -1, 'falling')).toBe(10)
    expect(findEdge(clk, 20, -1, 'any')).toBe(15)
  })
  it('gives null after the last change and before the first', () => {
    expect(findEdge(clk, 20, 1, 'any')).toBeNull()
    expect(findEdge(clk, 15, 1, 'rising')).toBeNull()
    expect(findEdge(clk, 0, -1, 'any')).toBeNull()
    // the first value of the signal is not a falling edge
    expect(findEdge(clk, 5, -1, 'falling')).toBeNull()
  })
  it('rising and falling only exist for 1-bit signals', () => {
    expect(findEdge(bus, 0, 1, 'rising')).toBeNull()
    expect(findEdge(bus, 0, 1, 'falling')).toBeNull()
  })
})

describe('valueBits', () => {
  it('reads the formats of force and fills to the width', () => {
    expect(valueBits('16#A', 4)).toBe('1010')
    expect(valueBits('x"A"', 4)).toBe('1010')
    expect(valueBits('10#9', 4)).toBe('1001')
    expect(valueBits('11', 4)).toBe('0011')
    expect(valueBits('X1', 4)).toBe('xxx1')
    expect(valueBits('-1', 4)).toBe('1111')
  })
  it('rejects what is not a value or does not fit', () => {
    expect(valueBits('16#1F', 4)).toBeNull()
    expect(valueBits('10101', 4)).toBeNull()
    expect(valueBits('hello', 4)).toBeNull()
    expect(valueBits('', 4)).toBeNull()
  })
})

describe('findValue', () => {
  it('finds the same instant for 16#A, 1010 and x"A" in a 4-bit vector', () => {
    expect(findValue(bus, 0, 1, '16#A')).toBe(20)
    expect(findValue(bus, 0, 1, '1010')).toBe(20)
    expect(findValue(bus, 0, 1, 'x"A"')).toBe(20)
  })
  it('walks to the next and to the previous occurrence', () => {
    expect(findValue(bus, 20, 1, '16#A')).toBe(40)
    expect(findValue(bus, 40, -1, '1010')).toBe(20)
    expect(findValue(bus, 45, -1, '1010')).toBe(40)
    expect(findValue(bus, 40, 1, '1010')).toBeNull()
  })
  it('compares after filling to the width of the signal', () => {
    expect(findValue(bus, 0, 1, '11')).toBe(10)
    expect(findValue(bus, 0, 1, '10#1')).toBe(30)
    expect(findValue(clk, 0, 1, '1')).toBe(5)
  })
  it('matches metavalues, case ignored', () => {
    expect(findValue(bus, 5, -1, 'U')).toBe(0)
    expect(findValue(bus, 0, 1, '1X10')).toBe(50)
  })
  it('gives null for a value that never occurs or is not valid', () => {
    expect(findValue(bus, 0, 1, '16#F')).toBeNull()
    expect(findValue(bus, 0, 1, '16#1F')).toBeNull()
    expect(findValue(bus, 0, 1, 'nope')).toBeNull()
  })
  it('compares real signals as written', () => {
    const r = sig(64, [[0, '0'], [10, '1.5']], 'real')
    expect(findValue(r, 0, 1, '1.5')).toBe(10)
  })
})
