/**
 * Tokens and expressions of the VHDL subset the vibesim exporter translates: logic operators,
 * names, bit indexes, slices, concatenation, literals, comparisons, addition, subtraction and the
 * numeric_std conversions, qualified expressions included. Anything else is reported by throwing `Unsupported`. Parses no
 * statements (see parse.ts) and builds no circuit.
 */
import { stripComments } from '../vhdl/scan'

/** A piece of VHDL outside the translated subset; `line` is where it is in the source (from 1). */
export class Unsupported extends Error {
  constructor(
    readonly line: number,
    message: string
  ) {
    super(message)
  }
}

export interface Token {
  /** `end` is the token returned past the last one. */
  kind: 'id' | 'number' | 'char' | 'string' | 'symbol' | 'end'
  /** Identifiers in lower case; literals without their quotes. */
  text: string
  line: number
  /** Base of a bit string literal such as `x"A5"`; absent on a plain string. */
  base?: 'b' | 'o' | 'x'
}

const TOKEN = /([a-z]\w*)|(\d[\d_]*)|'(.)'|"([^"\n]*)"|(<=|=>|\/=|:=|>=|\*\*|<>|\S)/iy

/** Split VHDL source into tokens, without comments, each with its line in `src`. */
export function tokenize(src: string): Token[] {
  // stripComments deletes block comments together with their line breaks, which would shift the
  // line of everything after them; blank them first, keeping the breaks
  const code = stripComments(src.replace(/--.*$|\/\*[\s\S]*?\*\//gm, (c) => (c.startsWith('--') ? c : c.replace(/[^\n]/g, ' '))))
  const tokens: Token[] = []
  let line = 1
  let i = 0
  while (i < code.length) {
    if (/\s/.test(code[i])) {
      if (code[i] === '\n') line++
      i++
      continue
    }
    TOKEN.lastIndex = i
    const m = TOKEN.exec(code)!
    i = TOKEN.lastIndex
    if (m[1] !== undefined) {
      const id = m[1].toLowerCase()
      const close = code[i] === '"' ? code.indexOf('"', i + 1) : -1
      if ((id === 'b' || id === 'o' || id === 'x') && close >= 0) {
        tokens.push({ kind: 'string', text: code.slice(i + 1, close), line, base: id })
        i = close + 1
      } else tokens.push({ kind: 'id', text: id, line })
    } else if (m[2] !== undefined) tokens.push({ kind: 'number', text: m[2], line })
    else if (m[3] !== undefined) tokens.push({ kind: 'char', text: m[3], line })
    else if (m[4] !== undefined) tokens.push({ kind: 'string', text: m[4], line })
    else tokens.push({ kind: 'symbol', text: m[5], line })
  }
  return tokens
}

/** A reading position in a token list. */
export class Cursor {
  pos: number

  constructor(
    private readonly tokens: Token[],
    start = 0
  ) {
    this.pos = start
  }

  /** The token `offset` places ahead, without consuming it. */
  peek(offset = 0): Token {
    return this.tokens[this.pos + offset] ?? { kind: 'end', text: 'end of file', line: this.tokens[this.tokens.length - 1]?.line ?? 1 }
  }

  /** Consume and return the current token. */
  next(): Token {
    const t = this.peek()
    if (this.pos < this.tokens.length) this.pos++
    return t
  }

  /** Tell whether the token `offset` places ahead is the keyword or symbol `word`. */
  is(word: string, offset = 0): boolean {
    const t = this.peek(offset)
    return (t.kind === 'id' || t.kind === 'symbol') && t.text === word
  }

  /** Consume the current token when it is the keyword or symbol `word`. */
  accept(word: string): boolean {
    if (!this.is(word)) return false
    this.pos++
    return true
  }

  /** Consume the keyword or symbol `word`; throws `Unsupported` when something else is there. */
  expect(word: string): Token {
    if (!this.is(word)) throw new Unsupported(this.peek().line, `expected "${word}", found "${this.peek().text}"`)
    return this.next()
  }

  /** Consume an identifier; throws `Unsupported` when something else is there. */
  id(): Token {
    if (this.peek().kind !== 'id') throw new Unsupported(this.peek().line, `expected a name, found "${this.peek().text}"`)
    return this.next()
  }
}

export type GateOp = 'and' | 'or' | 'xor' | 'nand' | 'nor' | 'xnor'
export type CompareOp = '=' | '/=' | '<' | '>' | '<=' | '>='

export type Expr =
  | { kind: 'name'; line: number; name: string }
  /** Bits `hi` down to `lo` of a signal; a single indexed bit has `hi === lo`. */
  | { kind: 'slice'; line: number; name: string; hi: number; lo: number }
  /** `bits` holds only `0` and `1`, most significant first. */
  | { kind: 'literal'; line: number; bits: string }
  /** `(others => bit)`: as wide as the context asks. */
  | { kind: 'others'; line: number; bit: '0' | '1' }
  | { kind: 'not'; line: number; arg: Expr }
  /** Two or more operands joined by the same operator. */
  | { kind: 'gate'; line: number; op: GateOp; args: Expr[] }
  /** Operands of `&`, most significant first. */
  | { kind: 'concat'; line: number; args: Expr[] }
  /** `left op right`; always 1 bit. */
  | { kind: 'compare'; line: number; op: CompareOp; left: Expr; right: Expr }
  /** An integer literal: as wide as the context asks. */
  | { kind: 'integer'; line: number; value: number }
  | { kind: 'arith'; line: number; op: '+' | '-'; left: Expr; right: Expr }
  /** `unsigned(x)`, `unsigned'(x)`, `signed(x)`, `std_logic_vector(x)`, `to_unsigned(n, w)`, `to_signed(n, w)`: the same bits, read as `signed` or not. */
  | { kind: 'convert'; line: number; signed: boolean; arg: Expr }
  /** `resize(arg, width)`. */
  | { kind: 'resize'; line: number; arg: Expr; width: number }

const GATE_OPS: readonly string[] = ['and', 'or', 'xor', 'nand', 'nor', 'xnor']
const COMPARE_OPS: readonly string[] = ['=', '/=', '<', '>', '<=', '>=']
/** Operators that stay outside the subset, with the name each one is reported by. */
const REFUSED_OPS: ReadonlyMap<string, string> = new Map([
  ['*', 'multiplication'],
  ['**', 'exponentiation'],
  ...['/', 'mod', 'rem'].map((op): [string, string] => [op, 'division']),
  ...['sll', 'srl', 'sla', 'sra', 'rol', 'ror'].map((op): [string, string] => [op, 'a shift']),
  ['abs', 'abs']
])
/** Type names usable as a conversion, which changes no bit. */
const CONVERSIONS: ReadonlySet<string> = new Set(['unsigned', 'signed', 'std_logic_vector', 'std_ulogic_vector'])
/** Words that end an expression, so they are never taken as a signal name. */
const RESERVED: ReadonlySet<string> = new Set([
  ...GATE_OPS,
  ...REFUSED_OPS.keys(),
  'not', 'when', 'else', 'select', 'after', 'others', 'open', 'downto', 'to', 'end', 'begin', 'is', 'with',
  'generate', 'process', 'port', 'generic', 'map', 'unaffected', 'null'
])

/**
 * Parse a constant integer expression: numbers and the names in `generics` joined by `+`, `-`
 * and `*`, with parentheses. Throws `Unsupported` on anything else.
 */
export function parseInteger(c: Cursor, generics: ReadonlyMap<string, number>): number {
  const atom = (): number => {
    const t = c.next()
    if (t.kind === 'number') return Number(t.text.replace(/_/g, ''))
    if (t.kind === 'id' && generics.has(t.text)) return generics.get(t.text)!
    if (t.kind === 'symbol' && t.text === '(') {
      const v = parseInteger(c, generics)
      c.expect(')')
      return v
    }
    throw new Unsupported(t.line, `expected a constant integer, found "${t.text}"`)
  }
  const term = (): number => {
    let v = atom()
    while (c.accept('*')) v *= atom()
    return v
  }
  let v = term()
  for (;;) {
    if (c.accept('+')) v += term()
    else if (c.accept('-')) v -= term()
    else return v
  }
}

/** Bits of a character, string or bit string literal, most significant first. */
function literalBits(t: Token): string {
  const digits = t.text.replace(/_/g, '').toLowerCase()
  const size = t.base === 'x' ? 4 : t.base === 'o' ? 3 : 1
  const valid = t.base === 'x' ? /^[0-9a-f]*$/ : t.base === 'o' ? /^[0-7]*$/ : /^[01]*$/
  if (!valid.test(digits) || digits === '') {
    const quote = t.kind === 'char' ? "'" : '"'
    throw new Unsupported(t.line, `literal ${t.base ?? ''}${quote}${t.text}${quote} is not supported: only the values 0 and 1 can be translated`)
  }
  return [...digits].map((d) => parseInt(d, 16).toString(2).padStart(size, '0')).join('')
}

/** Parse the `n, w)` of `to_unsigned(n, w)` or `to_signed(n, w)` into the `w` bits of `n` (two's complement when negative). */
function integerBits(c: Cursor, generics: ReadonlyMap<string, number>, signed: boolean, line: number): string {
  const negative = c.accept('-')
  const value = BigInt(parseInteger(c, generics)) * (negative ? -1n : 1n)
  c.expect(',')
  const width = parseInteger(c, generics)
  c.expect(')')
  if (width < 1) throw new Unsupported(line, `a width of ${width} bits is not supported`)
  const limit = 1n << BigInt(signed ? width - 1 : width)
  if (value >= limit || value < (signed ? -limit : 0n)) throw new Unsupported(line, `${value} does not fit in ${width} ${signed ? 'signed' : 'unsigned'} bit(s)`)
  return BigInt.asUintN(width, value).toString(2).padStart(width, '0')
}

function primary(c: Cursor, generics: ReadonlyMap<string, number>): Expr {
  const t = c.next()
  if (t.kind === 'char' || t.kind === 'string') return { kind: 'literal', line: t.line, bits: literalBits(t) }
  if (t.kind === 'number') return { kind: 'integer', line: t.line, value: Number(t.text.replace(/_/g, '')) }
  if (t.kind === 'symbol' && t.text === '(') {
    // `(sig'range => bit)` fills the context just as `(others => bit)` does
    const range = c.peek().kind === 'id' && c.is("'", 1) && c.is('range', 2) && c.is('=>', 3)
    if (range) c.pos += 3
    if (range || c.accept('others')) {
      c.expect('=>')
      const bit = c.next()
      if (bit.kind !== 'char') throw new Unsupported(bit.line, `expected '0' or '1' after "others =>", found "${bit.text}"`)
      c.expect(')')
      return { kind: 'others', line: t.line, bit: literalBits(bit) as '0' | '1' }
    }
    const inner = parseExpression(c, generics)
    c.expect(')')
    return inner
  }
  if (t.kind === 'symbol' && (t.text === '+' || t.text === '-')) throw new Unsupported(t.line, `a sign ("${t.text}") before a value is not supported`)
  if (t.kind !== 'id' || RESERVED.has(t.text)) throw new Unsupported(t.line, `unexpected "${t.text}" in an expression`)
  // a qualified expression, `unsigned'("0001")`, changes no bit either, so it is read as the conversion
  if (CONVERSIONS.has(t.text) && c.is("'") && c.is('(', 1)) c.next()
  if (!c.accept('(')) return { kind: 'name', line: t.line, name: t.text }
  if (CONVERSIONS.has(t.text)) {
    const arg = parseExpression(c, generics)
    c.expect(')')
    return { kind: 'convert', line: t.line, signed: t.text === 'signed', arg }
  }
  if (t.text === 'to_unsigned' || t.text === 'to_signed') {
    const signed = t.text === 'to_signed'
    return { kind: 'convert', line: t.line, signed, arg: { kind: 'literal', line: t.line, bits: integerBits(c, generics, signed, t.line) } }
  }
  if (t.text === 'resize') {
    const arg = parseExpression(c, generics)
    c.expect(',')
    const width = parseInteger(c, generics)
    c.expect(')')
    return { kind: 'resize', line: t.line, arg, width }
  }
  let hi: number
  try {
    hi = parseInteger(c, generics)
  } catch (e) {
    if (!(e instanceof Unsupported)) throw e
    throw new Unsupported(t.line, `"${t.text}(...)": only a constant bit index or slice is supported, not a function call, type conversion or variable index`)
  }
  if (c.is('to')) throw new Unsupported(t.line, '"to" ranges are not supported; use "downto"')
  const lo = c.accept('downto') ? parseInteger(c, generics) : hi
  c.expect(')')
  return { kind: 'slice', line: t.line, name: t.text, hi, lo }
}

function unary(c: Cursor, generics: ReadonlyMap<string, number>): Expr {
  const t = c.peek()
  if (!c.accept('not')) return primary(c, generics)
  return { kind: 'not', line: t.line, arg: unary(c, generics) }
}

/** `&`, `+` and `-`, which VHDL gives the same precedence and evaluates from the left. */
function simple(c: Cursor, generics: ReadonlyMap<string, number>): Expr {
  let left = unary(c, generics)
  for (;;) {
    const t = c.peek()
    if (c.accept('&')) {
      const right = unary(c, generics)
      left = left.kind === 'concat' ? { ...left, args: [...left.args, right] } : { kind: 'concat', line: left.line, args: [left, right] }
    } else if (t.kind === 'symbol' && (t.text === '+' || t.text === '-')) {
      c.next()
      left = { kind: 'arith', line: t.line, op: t.text as '+' | '-', left, right: unary(c, generics) }
    } else break
  }
  const t = c.peek()
  const refused = t.kind === 'id' || t.kind === 'symbol' ? REFUSED_OPS.get(t.text) : undefined
  if (refused) throw new Unsupported(t.line, `${refused} ("${t.text}") is not supported; only + and - are`)
  return left
}

function relation(c: Cursor, generics: ReadonlyMap<string, number>): Expr {
  const left = simple(c, generics)
  const t = c.peek()
  if (t.kind !== 'symbol' || !COMPARE_OPS.includes(t.text)) return left
  c.next()
  return { kind: 'compare', line: t.line, op: t.text as CompareOp, left, right: simple(c, generics) }
}

/**
 * Parse one expression starting at the cursor and stop at the first token that is not part of it.
 * `generics` gives the integer generics usable in bit indexes. Throws `Unsupported`, with the
 * line, on anything outside the subset (multiplication, division, shifts, function calls other
 * than the numeric_std conversions, literals other than 0 and 1).
 */
export function parseExpression(c: Cursor, generics: ReadonlyMap<string, number>): Expr {
  const first = relation(c, generics)
  const t = c.peek()
  if (t.kind !== 'id' || !GATE_OPS.includes(t.text)) return first
  const op = t.text as GateOp
  const args = [first]
  while (c.accept(op)) args.push(relation(c, generics))
  const after = c.peek()
  // VHDL itself asks for parentheses in both cases, so there is no precedence to guess
  if (after.kind === 'id' && GATE_OPS.includes(after.text)) throw new Unsupported(after.line, `"${op}" and "${after.text}" cannot be mixed without parentheses`)
  if ((op === 'nand' || op === 'nor') && args.length > 2) throw new Unsupported(t.line, `"${op}" cannot be chained without parentheses`)
  return { kind: 'gate', line: t.line, op, args }
}
