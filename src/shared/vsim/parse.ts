/**
 * Parser of the VHDL subset the vibesim exporter translates: entity headers and architectures
 * made of signal declarations, concurrent assignments, instantiations and clocked processes
 * written in the register template. Everything else becomes a `Problem`. Builds no circuit
 * (see translate.ts).
 */
import { VSIM_MAX_WIDTH } from './model'
import { Cursor, parseExpression, parseInteger, tokenize, Unsupported, type Expr, type Token } from './expr'

/** A piece of VHDL that cannot be translated: file, line (from 1) and why. */
export interface Problem {
  path: string
  line: number
  message: string
}

export interface PortDecl {
  name: string
  mode: 'in' | 'out'
  /** In bits. */
  width: number
  /** Declared as `signed`, so ordering comparisons and `resize` take it as two's complement. */
  signed: boolean
  line: number
}

export interface SignalDecl {
  name: string
  width: number
  signed: boolean
  line: number
}

export interface EntityDecl {
  name: string
  path: string
  line: number
  /** Integer generics and their default values, in declaration order. */
  generics: Map<string, number>
  /** `in` and `out` ports, in declaration order. */
  ports: PortDecl[]
}

/** What an assignment or an output of an instance drives: a whole signal, or bits `hi` down to `lo` of it. */
export interface Target {
  name: string
  hi?: number
  lo?: number
  line: number
}

/** One element of a `generic map` or `port map`; `formal` is absent when associated by position. */
export interface Association<T> {
  formal?: string
  actual: T
  line: number
}

/** `target <= value when condition else ... else value;` (the last choice has no condition). */
export interface Assign {
  kind: 'assign'
  line: number
  target: Target
  choices: { value: Expr; condition?: Expr }[]
}

/** `with selector select target <= value when choices, ...;` (`choices` is `others` or literals). */
export interface Select {
  kind: 'select'
  line: number
  target: Target
  selector: Expr
  cases: { value: Expr; choices: Expr[] | 'others' }[]
}

export interface Instance {
  kind: 'instance'
  line: number
  label: string
  /** Name of the instantiated entity (a component is taken as the entity of the same name). */
  entity: string
  generics: Association<number>[]
  /** `null` is `open`. */
  ports: Association<Expr | null>[]
}

/**
 * A clocked process in the register template: every signal in `assigns` is a register that loads
 * `value` at the clock edge.
 */
export interface Registers {
  kind: 'registers'
  /** Line of the `process` keyword. */
  line: number
  clock: string
  /** Loads at the falling edge instead of the rising one. */
  falling: boolean
  /** Asynchronous reset: the registers are zero while this 1-bit condition holds. */
  reset?: Expr
  /** Synchronous reset: at an edge where this 1-bit condition holds, zero is loaded instead of `value`. */
  clear?: Expr
  /** At an edge where this 1-bit condition does not hold (and `clear` does not either), the registers keep their value. */
  enable?: Expr
  assigns: { target: Target; value: Expr }[]
}

export type Statement = Assign | Select | Instance | Registers

export interface ArchitectureBody {
  signals: SignalDecl[]
  statements: Statement[]
}

/** Where a design unit starts: `tokens[start]` is its `entity` or `architecture` keyword. */
export interface UnitRef {
  name: string
  path: string
  line: number
  tokens: Token[]
  start: number
}

export interface UnitIndex {
  /** By entity name. */
  entities: Map<string, UnitRef>
  /** By entity name, in the order of the sources. */
  architectures: Map<string, UnitRef[]>
  /** Entities named by some configuration declaration. */
  configured: Set<string>
}

const SCALAR_TYPES: ReadonlySet<string> = new Set(['std_logic', 'std_ulogic', 'bit'])
const VECTOR_TYPES: ReadonlySet<string> = new Set(['std_logic_vector', 'std_ulogic_vector', 'bit_vector', 'unsigned', 'signed'])
const INTEGER_TYPES: ReadonlySet<string> = new Set(['integer', 'natural', 'positive'])

/**
 * Find the entities and architectures declared in `sources`, without parsing their contents,
 * so units the top never uses cannot raise problems. Names are in lower case.
 */
export function indexUnits(sources: { path: string; text: string }[]): UnitIndex {
  const index: UnitIndex = { entities: new Map(), architectures: new Map(), configured: new Set() }
  for (const { path, text } of sources) {
    const tokens = tokenize(text)
    const word = (i: number, text: string) => tokens[i]?.kind === 'id' && tokens[i].text === text
    for (let i = 0; i < tokens.length; i++) {
      if (i > 0 && word(i - 1, 'end')) continue
      const name = tokens[i + 1]
      if (name?.kind !== 'id') continue
      if (word(i, 'entity') && word(i + 2, 'is')) {
        if (!index.entities.has(name.text)) index.entities.set(name.text, { name: name.text, path, line: tokens[i].line, tokens, start: i })
      } else if (word(i, 'architecture') && word(i + 2, 'of') && word(i + 4, 'is')) {
        const entity = tokens[i + 3].text
        index.architectures.set(entity, [...(index.architectures.get(entity) ?? []), { name: name.text, path, line: tokens[i].line, tokens, start: i }])
      } else if (word(i, 'configuration') && word(i + 2, 'of') && tokens[i + 3]) index.configured.add(tokens[i + 3].text)
    }
  }
  return index
}

/** Advance to one of `stops` outside parentheses, to a `)` that closes an outer parenthesis, or to the end. Consumes none of them. */
function skipTo(c: Cursor, stops: string[]): void {
  let depth = 0
  for (;;) {
    const t = c.peek()
    if (t.kind === 'end') return
    if (depth === 0 && stops.some((s) => c.is(s))) return
    if (c.is('(')) depth++
    else if (c.is(')') && depth-- === 0) return
    c.next()
  }
}

/** Advance past the next `word`. */
function skipPast(c: Cursor, word: string): void {
  while (c.peek().kind !== 'end' && !c.accept(word)) c.next()
}

/** Advance past the `end <keyword> ...;` that closes the statement at the cursor, which may nest others of the same kind. */
function skipBlock(c: Cursor, keyword: string): void {
  let level = 0
  while (c.peek().kind !== 'end') {
    if (c.is('end') && c.is(keyword, 1)) {
      c.next()
      c.next()
      if (--level <= 0) break
      continue
    }
    if (c.is(keyword)) level++
    c.next()
  }
  skipPast(c, ';')
}

function nameList(c: Cursor): Token[] {
  const names = [c.id()]
  while (c.accept(',')) names.push(c.id())
  return names
}

interface TypeInfo {
  /** In bits. */
  width: number
  signed: boolean
}

/**
 * Parse a port or signal type and return its width in bits and whether it is `signed`.
 * `subtypes` holds the subtypes declared so far, by name. Throws `Unsupported` for types and
 * ranges outside the subset.
 */
function parseType(c: Cursor, generics: ReadonlyMap<string, number>, subtypes?: ReadonlyMap<string, TypeInfo>): TypeInfo {
  const t = c.next()
  const subtype = t.kind === 'id' ? subtypes?.get(t.text) : undefined
  if (subtype) return subtype
  if (t.kind === 'id' && SCALAR_TYPES.has(t.text)) return { width: 1, signed: false }
  if (t.kind !== 'id' || !VECTOR_TYPES.has(t.text)) throw new Unsupported(t.line, `type "${t.text}" is not supported`)
  if (!c.accept('(')) throw new Unsupported(t.line, `${t.text} needs a range "(N downto 0)"`)
  const hi = parseInteger(c, generics)
  if (c.is('to')) throw new Unsupported(t.line, '"to" ranges are not supported; use "(N downto 0)"')
  c.expect('downto')
  const lo = parseInteger(c, generics)
  c.expect(')')
  if (lo !== 0) throw new Unsupported(t.line, `the range must end at 0, not at ${lo}`)
  if (hi < 0 || hi + 1 > VSIM_MAX_WIDTH) throw new Unsupported(t.line, `a width of ${hi + 1} bits is not supported (1 to ${VSIM_MAX_WIDTH})`)
  return { width: hi + 1, signed: t.text === 'signed' }
}

/** Parse `( item; item; ... );`, calling `item` at the start of each one; an item that throws `Unsupported` is reported and skipped. */
function clause(c: Cursor, report: (e: unknown) => void, item: () => void): void {
  if (!c.accept('(')) return
  do {
    const start = c.pos
    try {
      item()
    } catch (e) {
      report(e)
      // the item may have stopped inside its own parentheses; skip it again from its start
      c.pos = start
    }
    skipTo(c, [';'])
  } while (c.accept(';'))
  c.accept(')')
  c.accept(';')
}

/** Make the handler that turns an `Unsupported` into a problem of file `path` and rethrows anything else. */
function reporter(path: string, problems: Problem[]): (e: unknown) => void {
  return (e) => {
    if (!(e instanceof Unsupported)) throw e
    problems.push({ path, line: e.line, message: e.message })
  }
}

/**
 * Parse the generics and ports of the entity at `ref`. Generics that are not integers with a
 * default, ports that are not `in` or `out` and unsupported types go to `problems` and are left out.
 */
export function parseEntity(ref: UnitRef, problems: Problem[]): EntityDecl {
  const c = new Cursor(ref.tokens, ref.start + 3)
  const entity: EntityDecl = { name: ref.name, path: ref.path, line: ref.line, generics: new Map(), ports: [] }
  const report = reporter(ref.path, problems)
  if (c.accept('generic')) {
    clause(c, report, () => {
      const names = nameList(c)
      c.expect(':')
      const type = c.next()
      skipTo(c, [':=', ';'])
      if (!INTEGER_TYPES.has(type.text) || !c.accept(':=')) {
        throw new Unsupported(names[0].line, `generic "${names[0].text}" must be an integer with a default value`)
      }
      const value = parseInteger(c, entity.generics)
      for (const n of names) entity.generics.set(n.text, value)
    })
  }
  if (c.accept('port')) {
    clause(c, report, () => {
      c.accept('signal')
      const names = nameList(c)
      c.expect(':')
      const mode = ['in', 'out', 'inout', 'buffer', 'linkage'].find((m) => c.accept(m)) ?? 'in'
      if (mode !== 'in' && mode !== 'out') {
        throw new Unsupported(names[0].line, `port "${names.map((n) => n.text).join(', ')}" has mode ${mode}; only in and out are supported`)
      }
      const type = parseType(c, entity.generics)
      for (const n of names) entity.ports.push({ name: n.text, mode, ...type, line: n.line })
    })
  }
  return entity
}

function parseTarget(c: Cursor, generics: ReadonlyMap<string, number>): Target {
  const name = c.id()
  if (!c.accept('(')) return { name: name.text, line: name.line }
  const hi = parseInteger(c, generics)
  if (c.is('to')) throw new Unsupported(name.line, '"to" ranges are not supported; use "downto"')
  const lo = c.accept('downto') ? parseInteger(c, generics) : hi
  c.expect(')')
  return { name: name.text, hi, lo, line: name.line }
}

/** Parse a value of an assignment and drop its `after <time>` clause, which has no meaning in a circuit drawing. */
function parseValue(c: Cursor, generics: ReadonlyMap<string, number>): Expr {
  const value = parseExpression(c, generics)
  if (c.accept('after')) skipTo(c, ['when', 'else', ',', ';'])
  return value
}

function parseAssign(c: Cursor, generics: ReadonlyMap<string, number>): Assign {
  const target = parseTarget(c, generics)
  c.expect('<=')
  const choices: Assign['choices'] = []
  for (;;) {
    const value = parseValue(c, generics)
    if (!c.accept('when')) {
      choices.push({ value })
      return { kind: 'assign', line: target.line, target, choices }
    }
    choices.push({ value, condition: parseExpression(c, generics) })
    // without the last else the signal would keep its value, which is a latch
    if (!c.accept('else')) throw new Unsupported(target.line, 'a conditional assignment must end with an "else" value without condition')
  }
}

function parseSelect(c: Cursor, generics: ReadonlyMap<string, number>): Select {
  const line = c.expect('with').line
  const selector = parseExpression(c, generics)
  c.expect('select')
  const target = parseTarget(c, generics)
  c.expect('<=')
  const cases: Select['cases'] = []
  do {
    const value = parseValue(c, generics)
    c.expect('when')
    if (c.accept('others')) cases.push({ value, choices: 'others' })
    else {
      const choices = [parseExpression(c, generics)]
      while (c.accept('|')) choices.push(parseExpression(c, generics))
      cases.push({ value, choices })
    }
  } while (c.accept(','))
  return { kind: 'select', line, target, selector, cases }
}

/** Parse `map ( [formal =>] actual, ... )`, reading each actual with `actual`. */
function parseMap<T>(c: Cursor, actual: () => T): Association<T>[] {
  c.expect('map')
  c.expect('(')
  const out: Association<T>[] = []
  do {
    const line = c.peek().line
    let formal: string | undefined
    if (c.peek().kind === 'id' && c.is('=>', 1)) {
      formal = c.next().text
      c.next()
    }
    out.push({ formal, actual: actual(), line })
    if (c.is('=>')) throw new Unsupported(line, 'a port must be associated whole, not bit by bit, on the left of "=>"')
  } while (c.accept(','))
  c.expect(')')
  return out
}

function parseInstance(c: Cursor, label: Token, generics: ReadonlyMap<string, number>): Instance {
  let entity: Token
  if (c.accept('entity')) {
    c.id()
    c.expect('.')
    entity = c.id()
    if (c.accept('(')) {
      c.id()
      c.expect(')')
    }
  } else {
    c.accept('component')
    entity = c.id()
  }
  const genericMap = c.accept('generic') ? parseMap(c, () => parseInteger(c, generics)) : []
  const portMap = c.accept('port') ? parseMap(c, () => (c.accept('open') ? null : parseExpression(c, generics))) : []
  return { kind: 'instance', line: label.line, label: label.text, entity: entity.text, generics: genericMap, ports: portMap }
}

/** Tell whether `e` is a value made only of zeros, the only one a register of vibesim starts with or is reset to. */
function isZero(e: Expr): boolean {
  if (e.kind === 'literal') return !e.bits.includes('1')
  if (e.kind === 'others') return e.bit === '0'
  if (e.kind === 'integer') return e.value === 0
  return e.kind === 'convert' && isZero(e.arg)
}

/**
 * Read a clock edge at the cursor: `rising_edge(clk)`, `falling_edge(clk)`, `clk'event and clk = '1'`
 * (or `'0'`, or the two halves swapped), inside any number of parentheses. Returns undefined,
 * consuming nothing, when something else is there.
 */
function parseEdge(c: Cursor): { clock: string; falling: boolean } | undefined {
  const start = c.pos
  let depth = 0
  while (c.accept('(')) depth++
  const event = (at: number) => c.peek(at).kind === 'id' && c.is("'", at + 1) && c.is('event', at + 2)
  const level = (at: number) => c.peek(at).kind === 'id' && c.is('=', at + 1) && c.peek(at + 2).kind === 'char'
  let edge: { clock: string; falling: boolean } | undefined
  if ((c.is('rising_edge') || c.is('falling_edge')) && c.is('(', 1) && c.peek(2).kind === 'id' && c.is(')', 3)) {
    edge = { clock: c.peek(2).text, falling: c.is('falling_edge') }
    c.pos += 4
  } else {
    const value = event(0) && c.is('and', 3) && level(4) ? c.peek(6) : level(0) && c.is('and', 3) && event(4) ? c.peek(2) : undefined
    if (value && c.peek().text === c.peek(4).text && (value.text === '0' || value.text === '1')) {
      edge = { clock: c.peek().text, falling: value.text === '0' }
      c.pos += 7
    }
  }
  while (edge && depth > 0 && c.accept(')')) depth--
  if (edge && depth === 0) return edge
  c.pos = start
  return undefined
}

/** Parse the `target <= value;` statements of one branch of an `if`, up to its `elsif`, `else` or `end`. */
function parseBranch(c: Cursor, generics: ReadonlyMap<string, number>): Registers['assigns'] {
  const assigns: Registers['assigns'] = []
  while (c.peek().kind !== 'end' && !['end', 'elsif', 'else'].some((k) => c.is(k))) {
    if (c.is('if')) throw new Unsupported(c.peek().line, 'an "if" at this place is outside the register template; rewrite the process or export in synthesized mode')
    const target = parseTarget(c, generics)
    c.expect('<=')
    assigns.push({ target, value: parseValue(c, generics) })
    c.expect(';')
  }
  return assigns
}

/** Check that `resets` gives zero to exactly the signals of `assigns`; `what` names the reset in the message. */
function checkResets(resets: Registers['assigns'], assigns: Registers['assigns'], what: string, line: number): void {
  const key = (t: Target) => `${t.name} ${t.hi ?? ''} ${t.lo ?? ''}`
  for (const r of resets) {
    // the Register of vibesim can only be cleared
    if (!isZero(r.value)) throw new Unsupported(r.target.line, `the ${what} gives "${r.target.name}" a value other than zero; only a reset to zero is supported`)
  }
  const missing = assigns.find((a) => !resets.some((r) => key(r.target) === key(a.target))) ?? resets.find((r) => !assigns.some((a) => key(a.target) === key(r.target)))
  if (missing) throw new Unsupported(line, `"${missing.target.name}" must be assigned both in the ${what} and in the branch that loads it`)
}

const PROCESS_HELP = 'rewrite it in the register template (if reset / elsif rising_edge(clk)) or export in synthesized mode'

/**
 * Parse the process whose tokens are `tokens[start]` to `tokens[end - 1]`, which must follow the
 * register template:
 *
 *   process (clk, rst) begin
 *     if <reset> then q <= zeros;           -- optional asynchronous reset
 *     elsif rising_edge(clk) then
 *       if <clear> then q <= zeros;         -- optional synchronous reset
 *       elsif <enable> then q <= value;     -- or `else`, or the only branch
 *       end if;
 *     end if;
 *   end process;
 *
 * Throws `Unsupported` for a combinational process (no clock edge), for `case`, `variable`,
 * `wait` and loops, and for any other shape.
 */
function parseProcess(tokens: Token[], start: number, end: number, generics: ReadonlyMap<string, number>): Registers {
  const c = new Cursor(tokens, start)
  c.accept('postponed')
  const line = c.expect('process').line
  const body = tokens.slice(start, end)
  if (!body.some((t) => t.kind === 'id' && ['rising_edge', 'falling_edge', 'event'].includes(t.text))) {
    throw new Unsupported(line, 'a combinational process (one without a clock edge) is not supported; rewrite it with concurrent assignments ("when ... else", "with ... select") or export in synthesized mode')
  }
  const refused = body.find((t) => t.kind === 'id' && ['case', 'variable', 'wait', 'loop'].includes(t.text))
  if (refused) throw new Unsupported(refused.line, `"${refused.text}" inside a process is not supported; ${PROCESS_HELP}`)

  if (c.accept('(')) {
    skipTo(c, [])
    c.expect(')')
  }
  c.accept('is')
  if (!c.is('begin')) throw new Unsupported(c.peek().line, `a "${c.peek().text}" declaration inside a process is not supported`)
  c.next()

  const outer = c.expect('if')
  let edge = parseEdge(c)
  let reset: Expr | undefined
  let resets: Registers['assigns'] = []
  if (!edge) {
    reset = parseExpression(c, generics)
    c.expect('then')
    resets = parseBranch(c, generics)
    edge = c.accept('elsif') ? parseEdge(c) : undefined
    if (!edge) throw new Unsupported(outer.line, `after the asynchronous reset the process must go on with "elsif rising_edge(clk) then"; ${PROCESS_HELP}`)
  }
  c.expect('then')

  const result: Registers = { kind: 'registers', line, clock: edge.clock, falling: edge.falling, reset, assigns: [] }
  if (c.is('if')) {
    const inner = c.next()
    const condition = parseExpression(c, generics)
    c.expect('then')
    const first = parseBranch(c, generics)
    if (c.is('elsif') || c.is('else')) {
      result.clear = condition
      if (c.accept('elsif')) {
        result.enable = parseExpression(c, generics)
        c.expect('then')
      } else c.next()
      result.assigns = parseBranch(c, generics)
      checkResets(first, result.assigns, 'synchronous reset', inner.line)
      if (c.is('elsif') || c.is('else')) throw new Unsupported(c.peek().line, `more than two branches inside the clock edge are not supported; ${PROCESS_HELP}`)
    } else {
      result.enable = condition
      result.assigns = first
    }
    c.expect('end')
    c.expect('if')
    c.expect(';')
  } else result.assigns = parseBranch(c, generics)
  if (!c.is('end')) throw new Unsupported(c.peek().line, `"${c.peek().text}" at this place is outside the register template; ${PROCESS_HELP}`)
  c.next()
  c.expect('if')
  c.expect(';')
  if (!c.is('end') || !c.is('process', 1)) throw new Unsupported(c.peek().line, `statements after the "if" of the clock edge are not supported; ${PROCESS_HELP}`)
  if (result.assigns.length === 0) throw new Unsupported(line, 'this process assigns no signal')
  if (reset) checkResets(resets, result.assigns, 'asynchronous reset', outer.line)
  return result
}

/** Skip a subprogram declaration or body, up to and including its last `;`. */
function skipSubprogram(c: Cursor): void {
  skipTo(c, ['is', ';'])
  if (c.accept('is')) {
    // the `end` of the body is the first one that does not close an inner if, loop or case
    while (c.peek().kind !== 'end' && !(c.is('end') && !['if', 'loop', 'case'].some((k) => c.is(k, 1)))) c.next()
  }
  skipPast(c, ';')
}

/**
 * Parse the architecture at `ref`, which belongs to `entity`: its signals and its concurrent
 * statements. A `subtype` of a supported scalar or vector type is taken as that type. Every other
 * declaration or statement outside the subset (process outside the register template, generate,
 * block, subprogram, type, constant, signal with an initial value other than zero, unsupported
 * expression) goes to `problems`, with its line, and is left out, so one call lists them all.
 */
export function parseArchitecture(ref: UnitRef, entity: EntityDecl, problems: Problem[]): ArchitectureBody {
  const c = new Cursor(ref.tokens, ref.start + 5)
  const { generics } = entity
  const body: ArchitectureBody = { signals: [], statements: [] }
  const report = reporter(ref.path, problems)
  const refuse = (t: Token, what: string) => problems.push({ path: ref.path, line: t.line, message: `${what} is not supported` })
  const subtypes = new Map<string, TypeInfo>()
  /** Read `subtype name is <supported type>;` at the cursor into `subtypes`; false, consuming nothing, when it is something else. */
  const plainSubtype = (): boolean => {
    const start = c.pos
    try {
      c.expect('subtype')
      const name = c.id()
      c.expect('is')
      const type = parseType(c, generics, subtypes)
      c.expect(';')
      subtypes.set(name.text, type)
      return true
    } catch (e) {
      if (!(e instanceof Unsupported)) throw e
      c.pos = start
      return false
    }
  }

  while (c.peek().kind !== 'end' && !c.accept('begin')) {
    const t = c.peek()
    if (c.accept('signal')) {
      try {
        const names = nameList(c)
        c.expect(':')
        const type = parseType(c, generics, subtypes)
        for (const n of names) body.signals.push({ name: n.text, ...type, line: n.line })
        // every state of a vibesim circuit starts at 0, so another initial value would be lost
        if (c.accept(':=') && !isZero(parseExpression(c, generics))) {
          throw new Unsupported(names[0].line, `signal "${names[0].text}" has an initial value other than zero, which is not supported: every state in vibesim starts at 0`)
        }
      } catch (e) {
        report(e)
      }
      skipPast(c, ';')
    } else if (c.is('component')) {
      // a component is resolved to the entity of the same name, so its own port list is not needed
      skipBlock(c, 'component')
    } else if (['function', 'procedure', 'pure', 'impure'].some((k) => c.is(k))) {
      refuse(t, c.is('procedure') ? 'a procedure' : 'a function')
      skipSubprogram(c)
    } else if (c.is('subtype') && plainSubtype()) {
      // GHDL declares one for each port it wraps (`--out=vhdl`); it is only another name of the type
    } else if (c.is('type') || c.is('subtype')) {
      refuse(t, 'a type declaration (enumeration, record or array)')
      if (c.is('record', 3)) skipBlock(c, 'record')
      else skipPast(c, ';')
    } else {
      refuse(t, `a "${t.text}" declaration`)
      skipPast(c, ';')
    }
  }

  while (c.peek().kind !== 'end' && !c.is('end')) {
    try {
      const label = c.peek().kind === 'id' && c.is(':', 1) ? c.next() : undefined
      if (label) c.next()
      const t = c.peek()
      if (c.is('process') || c.is('postponed')) {
        const start = c.pos
        skipBlock(c, 'process')
        // parsed apart, so a process outside the template is reported and left behind whole
        try {
          body.statements.push(parseProcess(ref.tokens, start, c.pos, generics))
        } catch (e) {
          report(e)
        }
      } else if (c.is('block')) {
        refuse(t, 'a block')
        skipBlock(c, 'block')
      } else if (label && (c.is('for') || c.is('if') || c.is('case'))) {
        refuse(t, 'a generate statement')
        skipBlock(c, 'generate')
      } else if (c.is('assert')) {
        skipPast(c, ';')
      } else {
        if (c.is('with')) body.statements.push(parseSelect(c, generics))
        else if (label && (c.is('entity') || c.is('component') || (t.kind === 'id' && ['port', 'generic', ';'].some((k) => c.is(k, 1))))) {
          body.statements.push(parseInstance(c, label, generics))
        } else if (t.kind === 'id' && (c.is('<=', 1) || c.is('(', 1))) body.statements.push(parseAssign(c, generics))
        else throw new Unsupported(t.line, `unsupported statement starting with "${t.text}"`)
        c.expect(';')
      }
    } catch (e) {
      report(e)
      skipPast(c, ';')
    }
  }
  return body
}
