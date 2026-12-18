import { describe, it, expect } from 'vitest'
import { bumpCompile, clearElaborated, elaborationKey, isElaborated, markElaborated } from '../../src/main/ghdl/buildCache'

describe('buildCache', () => {
  it('keeps the key while nothing changes', () => {
    expect(elaborationKey('/p/a', 'top', 'tb 1')).toBe(elaborationKey('/p/a', 'top', 'tb 1'))
    expect(elaborationKey('/p/a', 'top')).toBe(elaborationKey('/p/a', 'top', ''))
  })

  it('changes the key when the force testbench text changes', () => {
    expect(elaborationKey('/p/a', 'force_tb', 'tb 1')).not.toBe(elaborationKey('/p/a', 'force_tb', 'tb 2'))
    expect(elaborationKey('/p/a', 'force_tb', 'tb 1')).not.toBe(elaborationKey('/p/a', 'force_tb'))
  })

  it('changes the key when the unit changes', () => {
    expect(elaborationKey('/p/a', 'top')).not.toBe(elaborationKey('/p/a', 'other'))
  })

  it('changes the key of a work directory when bumpCompile is called for it', () => {
    const before = elaborationKey('/p/b', 'top', 'tb')
    const other = elaborationKey('/p/c', 'top', 'tb')
    bumpCompile('/p/b')
    const after = elaborationKey('/p/b', 'top', 'tb')
    expect(after).not.toBe(before)
    expect(elaborationKey('/p/c', 'top', 'tb')).toBe(other)
    bumpCompile('/p/b')
    expect(elaborationKey('/p/b', 'top', 'tb')).not.toBe(after)
  })

  it('remembers only the last elaboration of each work directory', () => {
    const key = elaborationKey('/p/d', 'top')
    expect(isElaborated('/p/d', key)).toBe(false)
    markElaborated('/p/d', key)
    expect(isElaborated('/p/d', key)).toBe(true)
    expect(isElaborated('/p/e', key)).toBe(false)

    const forced = elaborationKey('/p/d', 'force_tb', 'tb')
    markElaborated('/p/d', forced)
    expect(isElaborated('/p/d', key)).toBe(false)

    bumpCompile('/p/d')
    expect(isElaborated('/p/d', elaborationKey('/p/d', 'force_tb', 'tb'))).toBe(false)
  })

  it('forgets the elaboration of a work directory when clearElaborated is called for it', () => {
    const key = elaborationKey('/p/f', 'top')
    const other = elaborationKey('/p/g', 'top')
    markElaborated('/p/f', key)
    markElaborated('/p/g', other)
    clearElaborated('/p/f')
    expect(isElaborated('/p/f', key)).toBe(false)
    expect(isElaborated('/p/g', other)).toBe(true)

    markElaborated('/p/f', key)
    expect(isElaborated('/p/f', key)).toBe(true)
  })
})
