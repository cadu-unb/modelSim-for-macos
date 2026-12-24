/** Display formatting of signal values (std_logic vectors as bit strings, MSB first). */

export type Radix = 'bin' | 'oct' | 'hex' | 'unsigned' | 'signed' | 'ascii'

/** Name of each radix in menus, in the order they are listed. */
export const RADIX_LABEL: Record<Radix, string> = {
  bin: 'Binary',
  oct: 'Octal',
  hex: 'Hexadecimal',
  unsigned: 'Unsigned',
  signed: 'Signed (decimal)',
  ascii: 'ASCII'
}

function metavalue(bits: string): string | null {
  if (/^[01HL]*$/i.test(bits)) return null
  const u = bits.toUpperCase()
  if (/^U+$/.test(u)) return 'U'
  if (/^Z+$/.test(u)) return 'Z'
  if (/^-+$/.test(u)) return '-'
  return 'X'
}

const norm = (b: string) => b.replace(/H/gi, '1').replace(/L/gi, '0')

/** Text of a string of 0s and 1s, one character per 8 bits; bytes that are not printable ASCII (32 to 126) become `.`. */
function asciiText(b: string): string {
  // a width that is not a multiple of 8 is completed with zeros on the left
  const padded = b.padStart(Math.ceil(b.length / 8) * 8, '0')
  let out = ''
  for (let i = 0; i < padded.length; i += 8) {
    const code = parseInt(padded.slice(i, i + 8), 2)
    out += code >= 32 && code <= 126 ? String.fromCharCode(code) : '.'
  }
  return out
}

/**
 * Format a std_logic_vector bit string (MSB first) in the given radix. Except in binary, a value
 * with undefined bits comes back as one letter: `U`, `Z`, `-` or `X`.
 */
export function formatValue(bits: string, radix: Radix): string {
  if (radix === 'bin') return bits.toUpperCase()
  const meta = metavalue(bits)
  if (meta) return meta
  const b = norm(bits)
  if (b.length === 0) return ''
  const n = BigInt('0b' + b)
  switch (radix) {
    case 'oct':
      return n.toString(8)
    case 'ascii':
      return asciiText(b)
    case 'hex':
      return n.toString(16).toUpperCase()
    case 'unsigned':
      return n.toString(10)
    case 'signed':
      return (b[0] === '1' ? n - (1n << BigInt(b.length)) : n).toString(10)
  }
}

/** ModelSim shows buses in binary; keep binary for small vectors and hex for wide ones. */
export function defaultRadix(width: number): Radix {
  return width <= 8 ? 'bin' : 'hex'
}
