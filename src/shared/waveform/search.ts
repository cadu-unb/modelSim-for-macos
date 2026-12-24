/**
 * Search in the changes of one signal: next or previous edge, and next or previous instant at
 * which the signal takes a value. Pure functions over `VcdSignal`; times are in VCD units.
 * Does not know about cursors, rows or the screen.
 */
import { changeIndexAt, type VcdSignal } from './vcd'

/** Which transitions `findEdge` stops at. `rising` and `falling` exist only for 1-bit signals. */
export type EdgeKind = 'any' | 'rising' | 'falling'

export const EDGE_KINDS: readonly EdgeKind[] = ['any', 'rising', 'falling']

/**
 * Time of the first change after `from` (dir = 1) or before it (dir = -1) accepted by `match`,
 * which receives the index of the change; null when there is none.
 */
function scan(sig: VcdSignal, from: number, dir: 1 | -1, match: (i: number) => boolean): number | null {
  const ch = sig.changes
  const k = changeIndexAt(sig, from)
  // a change exactly at `from` is where the search starts, never its result
  let i = dir === 1 ? k + 1 : ch[k]?.t === from ? k - 1 : k
  for (; i >= 0 && i < ch.length; i += dir) if (match(i)) return ch[i].t
  return null
}

const isHigh = (v: string) => v === '1' || v === 'h' || v === 'H'
const isLow = (v: string) => v === '0' || v === 'l' || v === 'L'

/**
 * Find the next (dir = 1) or previous (dir = -1) edge of `sig` from time `from`.
 * `any` stops at every change, including the first value of the signal; `rising` stops where a
 * 1-bit signal becomes 1 and `falling` where it becomes 0, and both give null for wider signals.
 * Returns the time of the edge, or null when there is none.
 */
export function findEdge(sig: VcdSignal, from: number, dir: 1 | -1, kind: EdgeKind): number | null {
  if (kind === 'any') return scan(sig, from, dir, () => true)
  if (sig.width !== 1) return null
  const to = kind === 'rising' ? isHigh : isLow
  // the first value of the signal is not a transition: it has no value before it
  return scan(sig, from, dir, (i) => i > 0 && to(sig.changes[i].v) && !to(sig.changes[i - 1].v))
}

/** 10, -3, 16#FF, 2#1010, 8#17, x"A5", h#A: the number formats of the `force` command. */
function parseNumber(v: string): bigint | null {
  let m = v.match(/^(-?)(\d+)#([0-9a-f_]+)#?$/i)
  if (m) {
    const radix = Number(m[2])
    const digits = m[3].replace(/_/g, '').toLowerCase()
    if (radix < 2 || radix > 16 || ![...digits].every((c) => parseInt(c, 16) < radix)) return null
    let n = 0n
    for (const c of digits) n = n * BigInt(radix) + BigInt(parseInt(c, 16))
    return m[1] ? -n : n
  }
  m = v.match(/^([xob])"?([0-9a-f_]+)"?$/i) ?? v.match(/^(h)#?([0-9a-f_]+)$/i)
  if (m) return parseNumber(`${{ x: 16, h: 16, o: 8, b: 2 }[m[1].toLowerCase() as 'x']}#${m[2]}`)
  if (/^-?\d+$/.test(v)) return BigInt(v)
  return null
}

/**
 * Turn a typed value into the bit string of a signal `width` bits wide, MSB first, in lower case.
 * Accepts what `force` accepts: bits (`0101`, `1x0z`), a number with base (`16#A`, `10#9`, `-3`)
 * or `x"A"`. A string of only 0 and 1 is binary, as in `force`; shorter values are left-filled
 * with 0 (or with the leading u/x/z). Returns null when the text is not a value or does not fit.
 */
export function valueBits(text: string, width: number): string | null {
  const v = text.trim()
  let bits: string
  if (/^[01uxzwlh-]+$/i.test(v) && !/^-\d+$/.test(v)) bits = v.toLowerCase()
  else {
    const n = parseNumber(v)
    if (n === null) return null
    const mod = 1n << BigInt(width)
    if (n >= mod || n < -(mod >> 1n)) return null
    bits = (((n % mod) + mod) % mod).toString(2)
  }
  if (bits.length > width) return null
  return bits.padStart(width, /^[uxz]/.test(bits) ? bits[0] : '0')
}

/**
 * Find the next (dir = 1) or previous (dir = -1) instant, from time `from`, at which `sig`
 * starts to be worth `value`. `value` is typed text in the formats of `valueBits`, compared
 * after being filled to the width of the signal; for a `real` signal it is compared as written.
 * Returns the time, or null when the value never occurs on that side or is not valid.
 */
export function findValue(sig: VcdSignal, from: number, dir: 1 | -1, value: string): number | null {
  const want = sig.kind === 'real' ? value.trim().toLowerCase() : valueBits(value, sig.width)
  if (want === null || want === '') return null
  return scan(sig, from, dir, (i) => sig.changes[i].v.toLowerCase() === want)
}
