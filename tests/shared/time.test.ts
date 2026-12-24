import { describe, it, expect } from 'vitest'
import { isTimeUnit, parseTime, TIME_UNITS } from '@shared/waveform/time'

describe('parseTime', () => {
  it('takes a number without unit as ns when no default unit is given', () => {
    expect(parseTime('100')).toBe(100e6)
    expect(parseTime('1.5us')).toBe(1.5e9)
    expect(parseTime('abc')).toBeNull()
  })

  it('takes a number without unit in the default unit given', () => {
    expect(parseTime('100', 'ps')).toBe(100e3)
    expect(parseTime('2', 'us')).toBe(2e9)
    expect(parseTime('7', 'fs')).toBe(7)
    expect(parseTime('3', 'ms')).toBe(3e12)
  })

  it('keeps an explicit unit whatever the default is', () => {
    expect(parseTime('100 ns', 'ps')).toBe(100e6)
  })
})

describe('isTimeUnit', () => {
  it('accepts only the units that can be chosen as default', () => {
    expect(TIME_UNITS.every(isTimeUnit)).toBe(true)
    expect(isTimeUnit('s')).toBe(false)
    expect(isTimeUnit('xyz')).toBe(false)
    expect(isTimeUnit(undefined)).toBe(false)
  })
})
