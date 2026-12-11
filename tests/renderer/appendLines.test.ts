import { describe, it, expect } from 'vitest'
import { appendLines } from '../../src/renderer/src/features/transcript/appendLines'

describe('appendLines', () => {
  it('keeps the order: previous lines first, then the batch as given', () => {
    expect(appendLines([1, 2], [3, 4, 5], 10)).toEqual([1, 2, 3, 4, 5])
  })

  it('keeps only the last max previous lines, followed by the whole batch', () => {
    const out = appendLines([1, 2, 3, 4, 5], [6, 7], 3)
    expect(out).toEqual([3, 4, 5, 6, 7])
    expect(out.length).toBe(3 + 2)
  })

  it('does not trim when the previous lines are exactly max', () => {
    expect(appendLines([1, 2, 3], [4], 3)).toEqual([1, 2, 3, 4])
  })

  it('an empty batch returns the same content', () => {
    expect(appendLines([1, 2, 3], [], 10)).toEqual([1, 2, 3])
    expect(appendLines([], [], 10)).toEqual([])
  })

  it('does not mutate the previous list or the batch', () => {
    const prev = [1, 2, 3, 4]
    const batch = [5]
    appendLines(prev, batch, 2)
    expect(prev).toEqual([1, 2, 3, 4])
    expect(batch).toEqual([5])
  })
})
