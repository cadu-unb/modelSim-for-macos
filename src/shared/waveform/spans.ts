/**
 * What to paint of one signal in a time range, as a list whose length depends on the width of the
 * screen and not on the number of value changes. Pure: it only computes positions, it paints nothing.
 */
import type { Change } from './vcd'

/**
 * A stretch of a signal to paint, in screen points counted from the start of the range.
 * Without `dense` the value `v` holds from `x0` to `x1`. With `dense: true` several changes fall
 * in less than 2 points and the stretch is to be painted as a block; `v` is then only the value
 * the block starts with.
 */
export interface Span {
  x0: number
  x1: number
  v: string
  dense?: true
}

/** how far outside the range a stretch may reach, in points, so that its ends are not seen */
const MARGIN = 2
/** a stretch narrower than this, in points, starts a dense block */
const DENSE_BELOW = 2
/** a dense block takes in every change closer than this, in points, to its start */
const DENSE_REACH = 3

/** Largest index in `lo..hi` for which `ok` is true, or `lo - 1`. `ok` must be true up to an index and false after it. */
function lastWhere(lo: number, hi: number, ok: (i: number) => boolean): number {
  let ans = lo - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (ok(mid)) {
      ans = mid
      lo = mid + 1
    } else hi = mid - 1
  }
  return ans
}

/**
 * List the stretches of `changes` (in time order) to paint in the time range `t0`..`t1`.
 * `scale` is time units per screen point; `end` is where the last value stops (the end of the run).
 * Positions are clamped to 2 points outside the range. A dense block is skipped by binary search,
 * so the cost and the length of the result follow the width of the range: at most 2 stretches per point.
 *
 *   visibleSpans([{ t: 0, v: '0' }, { t: 10, v: '1' }], 0, 20, 1, 20)
 *   // [{ x0: 0, x1: 10, v: '0' }, { x0: 10, x1: 20, v: '1' }]
 */
export function visibleSpans(changes: Change[], t0: number, t1: number, scale: number, end: number): Span[] {
  const out: Span[] = []
  const n = changes.length
  if (!n) return out
  const toX = (t: number) => (t - t0) / scale
  const maxX = toX(t1) + MARGIN
  // the value already holding at t0; a signal whose first change comes later starts there
  let k = Math.max(0, lastWhere(0, n - 1, (i) => changes[i].t <= t0))
  while (k < n && changes[k].t <= t1) {
    const x0 = Math.max(toX(changes[k].t), -MARGIN)
    const isLast = k + 1 >= n
    const x1 = Math.min(toX(isLast ? end : changes[k + 1].t), maxX)
    if (!isLast && x1 - x0 < DENSE_BELOW) {
      // the block ends at its last change within reach; the next stretch starts from that change
      const j = lastWhere(k + 1, n - 1, (i) => toX(changes[i].t) - x0 < DENSE_REACH)
      out.push({ x0, x1: Math.min(toX(changes[j].t), maxX), v: changes[k].v, dense: true })
      k = j
      continue
    }
    out.push({ x0, x1, v: changes[k].v })
    k++
  }
  return out
}
