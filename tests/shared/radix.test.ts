import { describe, it, expect } from 'vitest'
import { formatValue } from '@shared/waveform/radix'
import { formatTime } from '@shared/waveform/time'

describe('formatValue', () => {
  it('binary', () => expect(formatValue('1010', 'bin')).toBe('1010'))
  it('hex', () => {
    expect(formatValue('1010', 'hex')).toBe('A')
    expect(formatValue('100001111', 'hex')).toBe('10F')
  })
  it('unsigned', () => expect(formatValue('11111111', 'unsigned')).toBe('255'))
  it('signed', () => {
    expect(formatValue('1111', 'signed')).toBe('-1')
    expect(formatValue('0111', 'signed')).toBe('7')
    expect(formatValue('1000', 'signed')).toBe('-8')
  })
  it('octal', () => {
    expect(formatValue('11111111', 'oct')).toBe('377')
    expect(formatValue('1000', 'oct')).toBe('10')
  })
  it('ascii: one character per 8 bits, a dot for what is not printable', () => {
    expect(formatValue('0100100001101001', 'ascii')).toBe('Hi')
    expect(formatValue('00000001', 'ascii')).toBe('.')
    expect(formatValue('01111111', 'ascii')).toBe('.')
    expect(formatValue('0100000', 'ascii')).toBe(' ')
    // 9 bits: completed with zeros on the left to 16
    expect(formatValue('101000001', 'ascii')).toBe('.A')
  })
  it('wide unsigned uses bigint', () => expect(formatValue('1'.repeat(70), 'unsigned')).toBe((2n ** 70n - 1n).toString()))
  it('metavalues', () => {
    expect(formatValue('1x10', 'hex')).toBe('X')
    expect(formatValue('zzzz', 'hex')).toBe('Z')
    expect(formatValue('UUUU', 'unsigned')).toBe('U')
    expect(formatValue('1x10', 'bin')).toBe('1X10')
    expect(formatValue('1x10', 'oct')).toBe('X')
    expect(formatValue('zzzzzzzz', 'ascii')).toBe('Z')
    expect(formatValue('UUUUUUUU', 'ascii')).toBe('U')
  })
})

describe('formatTime', () => {
  it('picks a readable unit', () => {
    expect(formatTime(0)).toBe('0 ns')
    expect(formatTime(5_000_000)).toBe('5 ns')
    expect(formatTime(1_500_000_000)).toBe('1.5 us')
    expect(formatTime(250_000)).toBe('250 ps')
  })
})
