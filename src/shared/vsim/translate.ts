/**
 * Translates structural and dataflow VHDL, plus registers written as clocked processes, into the
 * vibesim circuit model: one circuit per entity reachable from the top, gates and arithmetic
 * components for expressions, a Register per registered signal and a Subcircuit per instance.
 * Refuses the whole project, listing every problem, when something is outside the subset. Writes
 * no `.vsim` text (see write.ts).
 */
import { VSIM_MAX_WIDTH, type VsimCircuit, type VsimComponent, type VsimProject, type VsimType } from './model'
import { Unsupported, type Expr, type GateOp } from './expr'
import { indexUnits, parseArchitecture, parseEntity, type Assign, type EntityDecl, type Instance, type Problem, type Registers, type Select, type Target } from './parse'

export type { Problem } from './parse'

/** Most inputs a logic gate of vibesim can have. */
const MAX_GATE_INPUTS = 32
/** Widest selector of a `with ... select`: the Multiplexer gets 2^bits inputs, so it has to stay drawable. */
const MAX_SELECT_BITS = 8
/** Components where every output bit depends on every bit of the inputs, not only on the bit at the same place. */
const WHOLE_WORD: ReadonlySet<VsimType> = new Set<VsimType>(['Adder', 'Subtractor', 'Comparator', 'Bit Extender'])

/** One assignment or instance output that drives bits `hi` down to `lo` of a signal through `wire`. */
interface Driver {
  hi: number
  lo: number
  wire: string
  line: number
}

interface Translated {
  entity: EntityDecl
  /** Output port -> input ports its value depends on. */
  deps: Map<string, Set<string>>
}

/** Builds the components of one circuit from the statements of one architecture. */
class Builder {
  readonly components: VsimComponent[] = []
  /** Width of every wire: ports, signals and generated ones. */
  readonly widths = new Map<string, number>()
  /** Ports and signals declared in the VHDL. */
  readonly kinds = new Map<string, 'in' | 'out' | 'signal'>()
  readonly drivers = new Map<string, Driver[]>()
  /** Ports and signals declared as `signed`. */
  private readonly signedNames = new Set<string>()
  private generated = 0

  /** Register a port or signal; false when the name is already taken. */
  declare(name: string, width: number, kind: 'in' | 'out' | 'signal', signed = false): boolean {
    if (this.kinds.has(name)) return false
    this.kinds.set(name, kind)
    this.widths.set(name, width)
    if (signed) this.signedNames.add(name)
    return true
  }

  /** Create a wire `n1`, `n2`, ... whose name is not a name of the VHDL code. */
  private fresh(width: number): string {
    let name: string
    do {
      name = `n${++this.generated}`
    } while (this.kinds.has(name))
    this.widths.set(name, width)
    return name
  }

  private signalWidth(name: string, line: number): number {
    if (!this.kinds.has(name)) throw new Unsupported(line, `"${name}" is not a port or signal of this entity`)
    return this.widths.get(name)!
  }

  /** Width of `e` in bits, or undefined when only the context can tell (`(others => ...)`). */
  private widthOf(e: Expr): number | undefined {
    switch (e.kind) {
      case 'name':
        return this.signalWidth(e.name, e.line)
      case 'slice': {
        const whole = this.signalWidth(e.name, e.line)
        if (e.lo < 0 || e.hi < e.lo || e.hi >= whole) throw new Unsupported(e.line, `"${e.name}" has no bits ${e.hi} downto ${e.lo} (it is ${whole} bit(s) wide)`)
        return e.hi - e.lo + 1
      }
      case 'literal':
        return e.bits.length
      case 'others':
        return undefined
      case 'not':
        return this.widthOf(e.arg)
      case 'gate':
        return e.args.map((a) => this.widthOf(a)).find((w) => w !== undefined)
      case 'concat': {
        const parts = e.args.map((a) => this.widthOf(a))
        if (parts.includes(undefined)) return undefined
        return (parts as number[]).reduce((a, b) => a + b, 0)
      }
      case 'compare':
        return 1
      case 'integer':
        return undefined
      case 'arith':
        return this.widthOf(e.left) ?? this.widthOf(e.right)
      case 'convert':
        return this.widthOf(e.arg)
      case 'resize':
        return e.width
    }
  }

  /** Tell whether `e` is a two's complement number: a `signed` signal, a conversion to `signed`, or arithmetic over one. */
  private signedOf(e: Expr): boolean {
    switch (e.kind) {
      case 'name':
      case 'slice':
        return this.signedNames.has(e.name)
      case 'convert':
        return e.signed
      case 'resize':
      case 'not':
        return this.signedOf(e.arg)
      case 'arith':
        return this.signedOf(e.left) || this.signedOf(e.right)
      default:
        return false
    }
  }

  /** Evaluate the two operands of `e` at the same width; an integer literal takes the width of the other one. */
  private operands(e: Extract<Expr, { kind: 'arith' | 'compare' }>, want?: number): { A: string; B: string; width: number } {
    const left = this.widthOf(e.left)
    const right = this.widthOf(e.right)
    if (left !== undefined && right !== undefined && left !== right) {
      throw new Unsupported(e.line, `the operands of "${e.op}" are ${left} and ${right} bits wide; make them equal with resize`)
    }
    const width = left ?? right ?? want
    if (width === undefined) throw new Unsupported(e.line, `the width of the operands of "${e.op}" cannot be determined`)
    return { A: this.evaluate(e.left, width), B: this.evaluate(e.right, width), width }
  }

  /**
   * Add the components that compute `e` and return the wire that carries the result.
   * `want` is the width the context asks for; `out` is the wire the result must be put on
   * (a generated wire, or the signal itself for a plain name, when absent).
   * Throws `Unsupported` on unknown names and on widths that do not match.
   */
  evaluate(e: Expr, want?: number, out?: string): string {
    const width = this.widthOf(e) ?? want
    if (width === undefined) throw new Unsupported(e.line, 'the width of this expression cannot be determined')
    if (want !== undefined && width !== want) throw new Unsupported(e.line, `this expression is ${width} bit(s) wide where ${want} are expected`)
    if (width > VSIM_MAX_WIDTH) throw new Unsupported(e.line, `this expression is ${width} bits wide; the limit is ${VSIM_MAX_WIDTH}`)
    const result = () => out ?? this.fresh(width)
    switch (e.kind) {
      case 'name':
        return this.copy(e.name, width, out)
      case 'slice': {
        const whole = this.signalWidth(e.name, e.line)
        if (width === whole) return this.copy(e.name, width, out)
        const wire = result()
        // end 0 takes the wanted bits; end 1 takes the others and stays unconnected
        const bitmap = Array.from({ length: whole }, (_, bit) => (bit >= e.lo && bit <= e.hi ? 0 : 1))
        this.components.push({ type: 'Splitter', width: whole, inputs: 2, bitmap, pins: { combined: e.name, end0: wire } })
        return wire
      }
      case 'literal':
      case 'others':
      case 'integer': {
        const value = e.kind === 'literal' ? BigInt('0b' + e.bits) : e.kind === 'integer' ? BigInt(e.value) : e.bit === '1' ? (1n << BigInt(width)) - 1n : 0n
        if (value >> BigInt(width) !== 0n) throw new Unsupported(e.line, `${value} does not fit in ${width} bit(s)`)
        const wire = result()
        this.components.push({ type: 'Constant', width, value, pins: { out: wire } })
        return wire
      }
      case 'not': {
        const input = this.evaluate(e.arg, width)
        const wire = result()
        this.components.push({ type: 'NOT', width, pins: { in: input, out: wire } })
        return wire
      }
      case 'gate':
        return this.gate(
          e.op,
          e.args.map((a) => this.evaluate(a, width)),
          width,
          out
        )
      case 'concat': {
        // end 0 holds the least significant bits, which belong to the operand written last
        const ends = e.args.map((a) => this.evaluate(a)).reverse()
        const wire = result()
        const bitmap = ends.flatMap((end, i) => new Array<number>(this.widths.get(end)!).fill(i))
        const pins: Record<string, string> = { combined: wire }
        ends.forEach((end, i) => (pins[`end${i}`] = end))
        this.components.push({ type: 'Splitter', width, inputs: ends.length, bitmap, pins })
        return wire
      }
      case 'compare':
        return this.compare(e, out)
      case 'arith': {
        const { A, B } = this.operands(e, width)
        const wire = result()
        this.components.push({ type: e.op === '+' ? 'Adder' : 'Subtractor', width, pins: { A, B, out: wire } })
        return wire
      }
      case 'convert':
        return this.evaluate(e.arg, width, out)
      case 'resize': {
        const from = this.widthOf(e.arg)
        if (from === undefined) throw new Unsupported(e.line, 'the width of the value given to resize cannot be determined')
        if (width < from) throw new Unsupported(e.line, `resize from ${from} to ${width} bits is not supported: it can only widen; take a slice to narrow`)
        if (width === from) return this.evaluate(e.arg, width, out)
        const input = this.evaluate(e.arg, from)
        const wire = result()
        // mode 0 fills with zeros, mode 2 repeats the sign bit
        this.components.push({ type: 'Bit Extender', width: from, width2: width, mode: this.signedOf(e.arg) ? 2 : 0, pins: { in: input, out: wire } })
        return wire
      }
    }
  }

  /** Return `wire` itself, or put a `Buffer` from it to `out` when the result must be on `out`. */
  private copy(wire: string, width: number, out?: string): string {
    if (out === undefined) return wire
    this.components.push({ type: 'Buffer', width, pins: { in: wire, out } })
    return out
  }

  private gate(op: GateOp, inputs: string[], width: number, out?: string): string {
    if (op === 'and' || op === 'or' || op === 'xor') return this.reduce(op.toUpperCase() as 'AND' | 'OR' | 'XOR', inputs, width, out)
    // nand and nor always have two operands; a chain of xnor is folded from the left, as VHDL evaluates it
    let acc = inputs[0]
    inputs.slice(1).forEach((input, i) => {
      const wire = i === inputs.length - 2 && out !== undefined ? out : this.fresh(width)
      this.components.push({ type: op.toUpperCase() as VsimType, width, inputs: 2, pins: { in0: acc, in1: input, out: wire } })
      acc = wire
    })
    return acc
  }

  /** One gate over all `inputs`, or a tree of them when there are more inputs than a gate can have. */
  private reduce(type: 'AND' | 'OR' | 'XOR', inputs: string[], width: number, out?: string): string {
    while (inputs.length > MAX_GATE_INPUTS) {
      const groups: string[] = []
      for (let i = 0; i < inputs.length; i += MAX_GATE_INPUTS) {
        const group = inputs.slice(i, i + MAX_GATE_INPUTS)
        groups.push(group.length === 1 ? group[0] : this.reduce(type, group, width))
      }
      inputs = groups
    }
    const wire = out ?? this.fresh(width)
    const pins: Record<string, string> = { out: wire }
    inputs.forEach((input, i) => (pins[`in${i}`] = input))
    this.components.push({ type, width, inputs: inputs.length, pins })
    return wire
  }

  /**
   * `=` and `/=` of 1 bit: the signal or its NOT against a literal, an XNOR or XOR otherwise.
   * Every other comparison: a Comparator, signed when an operand is, whose `lt`, `eq` and `gt`
   * outputs are combined as the operator asks.
   */
  private compare(e: Extract<Expr, { kind: 'compare' }>, out?: string): string {
    if (e.op === '=' || e.op === '/=') {
      const width = this.widthOf(e.left) ?? this.widthOf(e.right)
      if (width === 1) return this.compareBits({ equal: e.op === '=', left: e.left, right: e.right }, out)
    }
    const { A, B, width } = this.operands(e)
    const pins: Record<string, string> = { A, B }
    const output = (pin: 'lt' | 'eq' | 'gt', wire = this.fresh(1)) => (pins[pin] = wire)
    this.components.push({ type: 'Comparator', width, mode: this.signedOf(e.left) || this.signedOf(e.right) ? 1 : 0, pins })
    if (e.op === '=') return output('eq', out)
    if (e.op === '<') return output('lt', out)
    if (e.op === '>') return output('gt', out)
    const wire = out ?? this.fresh(1)
    if (e.op === '/=') this.components.push({ type: 'NOT', width: 1, pins: { in: output('eq'), out: wire } })
    else this.components.push({ type: 'OR', width: 1, inputs: 2, pins: { in0: output(e.op === '<=' ? 'lt' : 'gt'), in1: output('eq'), out: wire } })
    return wire
  }

  /** `=` (`equal`) or `/=` between two 1-bit values. */
  private compareBits(e: { equal: boolean; left: Expr; right: Expr }, out?: string): string {
    const literal = e.right.kind === 'literal' ? e.right : e.left.kind === 'literal' ? e.left : undefined
    if (literal) {
      if (literal.bits.length !== 1) throw new Unsupported(literal.line, `this literal is ${literal.bits.length} bits wide where 1 is expected`)
      const signal = this.evaluate(literal === e.right ? e.left : e.right, 1)
      if ((literal.bits === '1') === e.equal) return this.copy(signal, 1, out)
      const wire = out ?? this.fresh(1)
      this.components.push({ type: 'NOT', width: 1, pins: { in: signal, out: wire } })
      return wire
    }
    const left = this.evaluate(e.left, 1)
    const right = this.evaluate(e.right, 1)
    const wire = out ?? this.fresh(1)
    this.components.push({ type: e.equal ? 'XNOR' : 'XOR', width: 1, inputs: 2, pins: { in0: left, in1: right, out: wire } })
    return wire
  }

  /**
   * Register a driver of `target` and return the wire the driving component must output to:
   * the signal itself when it is driven whole, a generated wire when only some bits are
   * (`finish` joins those). `expected`, when given, is the width the driver has.
   * Throws `Unsupported` for unknown names, input ports, bad ranges and bits driven twice.
   */
  drive(target: Target, expected?: number): { wire: string; width: number } {
    const kind = this.kinds.get(target.name)
    if (!kind) throw new Unsupported(target.line, `"${target.name}" is not a port or signal of this entity`)
    if (kind === 'in') throw new Unsupported(target.line, `"${target.name}" is an input port and cannot be driven`)
    const whole = this.widths.get(target.name)!
    const hi = target.hi ?? whole - 1
    const lo = target.lo ?? 0
    if (lo < 0 || hi < lo || hi >= whole) throw new Unsupported(target.line, `"${target.name}" has no bits ${hi} downto ${lo} (it is ${whole} bit(s) wide)`)
    const width = hi - lo + 1
    if (expected !== undefined && expected !== width) throw new Unsupported(target.line, `"${target.name}" takes ${width} bit(s) here where ${expected} are driven`)
    const drivers = this.drivers.get(target.name) ?? []
    if (drivers.some((d) => d.lo <= hi && lo <= d.hi)) throw new Unsupported(target.line, `"${target.name}" has more than one driver`)
    const wire = width === whole ? target.name : this.fresh(width)
    this.drivers.set(target.name, [...drivers, { hi, lo, wire, line: target.line }])
    return { wire, width }
  }

  /** `target <= value;` and `target <= a when c1 else b when c2 else c;` (a chain of 2-input Multiplexers). */
  assign(st: Assign): void {
    const { wire, width } = this.drive(st.target)
    const last = st.choices.length - 1
    if (last === 0) {
      this.evaluate(st.choices[0].value, width, wire)
      return
    }
    // built from the last else backwards, so the first condition ends up deciding last and wins
    let rest = this.evaluate(st.choices[last].value, width)
    for (let i = last - 1; i >= 0; i--) {
      const sel = this.evaluate(st.choices[i].condition!, 1)
      const value = this.evaluate(st.choices[i].value, width)
      const out = i === 0 ? wire : this.fresh(width)
      this.components.push({ type: 'Multiplexer', width, sel: 1, pins: { in0: rest, in1: value, sel, out } })
      rest = out
    }
  }

  /** `with selector select target <= ...;`: one Multiplexer; inputs no choice names get the value of `others`. */
  select(st: Select): void {
    const { wire, width } = this.drive(st.target)
    const bits = this.widthOf(st.selector)
    if (bits === undefined) throw new Unsupported(st.line, 'the width of the selector cannot be determined')
    if (bits > MAX_SELECT_BITS) throw new Unsupported(st.line, `a selector of ${bits} bits is not supported (at most ${MAX_SELECT_BITS})`)
    const sel = this.evaluate(st.selector)
    const inputs = new Map<number, string>()
    let fallback: string | undefined
    for (const c of st.cases) {
      const value = this.evaluate(c.value, width)
      if (c.choices === 'others') {
        fallback = value
        continue
      }
      for (const choice of c.choices) {
        if (choice.kind !== 'literal' || choice.bits.length !== bits) throw new Unsupported(choice.line, `each choice must be a literal of ${bits} bit(s)`)
        const index = parseInt(choice.bits, 2)
        if (inputs.has(index)) throw new Unsupported(choice.line, `choice "${choice.bits}" appears twice`)
        inputs.set(index, value)
      }
    }
    const pins: Record<string, string> = { sel, out: wire }
    for (let i = 0; i < 2 ** bits; i++) {
      const input = inputs.get(i) ?? fallback
      if (input === undefined) throw new Unsupported(st.line, 'the choices do not cover every value of the selector; add "when others"')
      pins[`in${i}`] = input
    }
    this.components.push({ type: 'Multiplexer', width, sel: bits, pins })
  }

  /**
   * A clocked process: one Register per assigned signal. The synchronous reset is a Multiplexer
   * that puts zero on `D`, and it also enables the load, since in VHDL it wins over the enable.
   */
  registers(st: Registers): void {
    if (this.signalWidth(st.clock, st.line) !== 1) throw new Unsupported(st.line, `the clock "${st.clock}" must be 1 bit wide`)
    const clr = st.reset && this.evaluate(st.reset, 1)
    const clear = st.clear && this.evaluate(st.clear, 1)
    let en = st.enable && this.evaluate(st.enable, 1)
    if (clear && en) en = this.reduce('OR', [clear, en], 1)
    for (const a of st.assigns) {
      const { wire, width } = this.drive(a.target)
      let d = this.evaluate(a.value, width)
      if (clear) {
        const zero = this.fresh(width)
        this.components.push({ type: 'Constant', width, value: 0n, pins: { out: zero } })
        const chosen = this.fresh(width)
        this.components.push({ type: 'Multiplexer', width, sel: 1, pins: { in0: d, in1: zero, sel: clear, out: chosen } })
        d = chosen
      }
      const pins: Record<string, string> = { D: d, clk: st.clock, Q: wire }
      if (en) pins.en = en
      if (clr) pins.clr = clr
      this.components.push({ type: 'Register', width, mode: st.falling ? 1 : 0, pins })
    }
  }

  /** An instantiation of `sub`: a Subcircuit whose pins are the ports of the entity. */
  instance(st: Instance, sub: EntityDecl): void {
    const generics = [...sub.generics.keys()]
    st.generics.forEach((g, i) => {
      const name = g.formal ?? generics[i]
      if (name === undefined || !sub.generics.has(name)) throw new Unsupported(g.line, `"${sub.name}" has no generic "${g.formal ?? `number ${i + 1}`}"`)
      const standard = sub.generics.get(name)
      // the circuit of an entity is built once, with the default values of its generics
      if (g.actual !== standard) throw new Unsupported(g.line, `generic map sets "${name}" to ${g.actual}; only its default value (${standard}) is supported`)
    })
    const pins: Record<string, string> = {}
    const associated = new Set<string>()
    st.ports.forEach((p, i) => {
      const port = p.formal === undefined ? sub.ports[i] : sub.ports.find((q) => q.name === p.formal)
      if (!port) throw new Unsupported(p.line, `"${sub.name}" has no port "${p.formal ?? `number ${i + 1}`}"`)
      if (associated.has(port.name)) throw new Unsupported(p.line, `port "${port.name}" is associated twice`)
      associated.add(port.name)
      if (port.mode === 'in') {
        if (p.actual === null) throw new Unsupported(p.line, `input port "${port.name}" cannot be left open`)
        pins[port.name] = this.evaluate(p.actual, port.width)
      } else if (p.actual !== null) {
        if (p.actual.kind !== 'name' && p.actual.kind !== 'slice') throw new Unsupported(p.line, `output port "${port.name}" must be connected to a signal, a bit or a slice`)
        pins[port.name] = this.drive(p.actual, port.width).wire
      }
    })
    const missing = sub.ports.find((p) => p.mode === 'in' && !associated.has(p.name))
    if (missing) throw new Unsupported(st.line, `input port "${missing.name}" of "${sub.name}" is not connected`)
    this.components.push({ type: 'Subcircuit', sub: sub.name, label: st.label, pins })
  }

  /** Join the drivers of every signal driven in parts with a Splitter. Call once, after the last statement. */
  finish(): void {
    for (const [name, drivers] of this.drivers) {
      if (drivers.length === 1 && drivers[0].wire === name) continue
      const sorted = [...drivers].sort((a, b) => a.lo - b.lo)
      // bits nothing drives go to one extra end, left unconnected
      const bitmap = Array.from({ length: this.widths.get(name)! }, (_, bit) => {
        const i = sorted.findIndex((d) => d.lo <= bit && bit <= d.hi)
        return i < 0 ? sorted.length : i
      })
      const pins: Record<string, string> = { combined: name }
      sorted.forEach((d, i) => (pins[`end${i}`] = d.wire))
      this.components.push({ type: 'Splitter', width: bitmap.length, inputs: Math.max(...bitmap) + 1, bitmap, pins })
    }
  }
}

/**
 * Follow, bit by bit, what each wire of the finished circuit depends on.
 * Returns the ports and signals that depend on themselves (`feedback`) and, for each output
 * port, the input ports it depends on (`deps`). Working per bit matters: in a ripple carry kept
 * in one vector, `c(1)` depends on `c(0)`, which is not feedback.
 */
function analyse(b: Builder, entity: EntityDecl, subs: ReadonlyMap<string, Translated>): { feedback: string[]; deps: Map<string, Set<string>> } {
  const ids = new Map<string, number>()
  // union-find: a Splitter makes a bit of its combined side and a bit of an end the same node
  const parent: number[] = []
  const node = (wire: string, bit: number): number => {
    const key = `${wire} ${bit}`
    let id = ids.get(key)
    if (id === undefined) {
      id = parent.length
      parent.push(id)
      ids.set(key, id)
    }
    return id
  }
  const find = (n: number): number => {
    while (parent[n] !== n) n = parent[n] = parent[parent[n]]
    return n
  }

  const edges: [number, number][] = []
  for (const c of b.components) {
    const width = c.width ?? 1
    if (c.type === 'Splitter') {
      const used = new Map<number, number>()
      c.bitmap!.forEach((end, bit) => {
        const index = used.get(end) ?? 0
        used.set(end, index + 1)
        const wire = c.pins[`end${end}`]
        if (wire !== undefined) parent[find(node(wire, index))] = find(node(c.pins.combined, bit))
      })
    } else if (c.type === 'Subcircuit') {
      for (const [output, inputs] of subs.get(c.sub!)!.deps) {
        const to = c.pins[output]
        if (to === undefined) continue
        for (const input of inputs) {
          const from = c.pins[input]
          for (let i = 0; i < b.widths.get(from)!; i++) for (let j = 0; j < b.widths.get(to)!; j++) edges.push([node(from, i), node(to, j)])
        }
      }
    } else if (c.type === 'Register') {
      // state: Q changes only at the clock edge (or with clr), so no path goes through a Register
    } else if (WHOLE_WORD.has(c.type)) {
      const outputs = c.type === 'Comparator' ? ['lt', 'eq', 'gt'] : ['out']
      for (const [pin, from] of Object.entries(c.pins)) {
        if (outputs.includes(pin)) continue
        for (const output of outputs) {
          const to = c.pins[output]
          if (to === undefined) continue
          for (let i = 0; i < b.widths.get(from)!; i++) for (let j = 0; j < b.widths.get(to)!; j++) edges.push([node(from, i), node(to, j)])
        }
      }
    } else {
      for (const [pin, wire] of Object.entries(c.pins)) {
        if (pin === 'out') continue
        for (let bit = 0; bit < width; bit++) {
          // every bit of a Multiplexer output depends on the whole selector; data pins are bitwise
          if (pin === 'sel') for (let s = 0; s < (c.sel ?? 1); s++) edges.push([node(wire, s), node(c.pins.out, bit)])
          else edges.push([node(wire, bit), node(c.pins.out, bit)])
        }
      }
    }
  }

  const next = new Map<number, Set<number>>()
  const prev = new Map<number, Set<number>>()
  const link = (map: Map<number, Set<number>>, from: number, to: number) => map.set(from, (map.get(from) ?? new Set()).add(to))
  for (const [from, to] of edges) {
    link(next, find(from), find(to))
    link(prev, find(to), find(from))
  }

  // drop, from both sides, the nodes that cannot be on a cycle; what stays is on or between cycles
  const alive = new Set<number>([...next.keys(), ...prev.keys()])
  const peel = (forward: Map<number, Set<number>>, backward: Map<number, Set<number>>) => {
    const pending = new Map<number, number>()
    for (const n of alive) pending.set(n, [...(backward.get(n) ?? [])].filter((m) => alive.has(m)).length)
    const queue = [...alive].filter((n) => pending.get(n) === 0)
    while (queue.length) {
      const n = queue.pop()!
      alive.delete(n)
      for (const m of forward.get(n) ?? []) {
        if (!alive.has(m)) continue
        pending.set(m, pending.get(m)! - 1)
        if (pending.get(m) === 0) queue.push(m)
      }
    }
  }
  peel(next, prev)
  peel(prev, next)

  const reachesItself = (start: number): boolean => {
    const seen = new Set<number>()
    const stack = [start]
    while (stack.length) {
      for (const m of next.get(stack.pop()!) ?? []) {
        if (m === start) return true
        if (!alive.has(m) || seen.has(m)) continue
        seen.add(m)
        stack.push(m)
      }
    }
    return false
  }
  const bitsOf = (name: string): number[] =>
    Array.from({ length: b.widths.get(name)! }, (_, bit) => ids.get(`${name} ${bit}`)).flatMap((id) => (id === undefined ? [] : [find(id)]))
  const feedback = alive.size ? [...b.kinds.keys()].filter((name) => bitsOf(name).some((n) => alive.has(n) && reachesItself(n))) : []

  const deps = new Map<string, Set<string>>()
  const inputs = entity.ports.filter((p) => p.mode === 'in')
  for (const output of entity.ports.filter((p) => p.mode === 'out')) {
    const seen = new Set<number>(bitsOf(output.name))
    const stack = [...seen]
    while (stack.length) {
      for (const m of prev.get(stack.pop()!) ?? []) {
        if (seen.has(m)) continue
        seen.add(m)
        stack.push(m)
      }
    }
    deps.set(output.name, new Set(inputs.filter((p) => bitsOf(p.name).some((n) => seen.has(n))).map((p) => p.name)))
  }
  return { feedback, deps }
}

/**
 * Translate entity `top` (case ignored) and every entity it instantiates, directly or not, into
 * a vibesim project with one circuit per entity; `main` is the top. `sources` are the VHDL files
 * of the project; units the top does not use are ignored, whatever they contain.
 * When anything used is outside the supported subset, `project` is null and `problems` lists
 * every such place, with file and line, because a circuit exported in part would simulate wrong.
 *
 * Example: `translateVhdl([{ path: '/p/ha.vhd', text }], 'half_adder')`.
 */
export function translateVhdl(sources: { path: string; text: string }[], top: string): { project: VsimProject | null; problems: Problem[] } {
  const problems: Problem[] = []
  const index = indexUnits(sources)
  const circuits: VsimCircuit[] = []
  const done = new Map<string, Translated>()

  /** Translate entity `name`, once; `stack` holds the entities being translated above it. */
  const translate = (name: string, stack: string[]): Translated => {
    const known = done.get(name)
    if (known) return known
    const ref = index.entities.get(name)!
    const entity = parseEntity(ref, problems)
    const ports = (mode: 'in' | 'out') => entity.ports.filter((p) => p.mode === mode).map((p) => ({ name: p.name, width: p.width }))
    const circuit: VsimCircuit = { name, inputs: ports('in'), outputs: ports('out'), components: [] }
    circuits.push(circuit)
    // until the body is analysed, every output is taken to depend on every input
    const result: Translated = { entity, deps: new Map(circuit.outputs.map((o) => [o.name, new Set(circuit.inputs.map((i) => i.name))])) }
    done.set(name, result)

    const architectures = index.architectures.get(name) ?? []
    const arch = architectures[architectures.length - 1]
    if (!arch) {
      problems.push({ path: ref.path, line: ref.line, message: `entity "${name}" has no architecture` })
      return result
    }
    const names = [...new Set(architectures.map((a) => a.name))]
    if (names.length > 1 && !index.configured.has(name)) {
      problems.push({ path: arch.path, line: arch.line, message: `entity "${name}" has ${names.length} architectures (${names.join(', ')}) and no configuration says which one to use` })
    }
    const body = parseArchitecture(arch, entity, problems)
    const b = new Builder()
    const declare = (d: { name: string; width: number; signed: boolean; line: number }, kind: 'in' | 'out' | 'signal', path: string) => {
      if (!b.declare(d.name, d.width, kind, d.signed)) problems.push({ path, line: d.line, message: `"${d.name}" is declared twice` })
    }
    for (const p of entity.ports) declare(p, p.mode, ref.path)
    for (const s of body.signals) declare(s, 'signal', arch.path)

    for (const st of body.statements) {
      try {
        if (st.kind === 'assign') b.assign(st)
        else if (st.kind === 'select') b.select(st)
        else if (st.kind === 'registers') b.registers(st)
        else {
          if (!index.entities.has(st.entity)) throw new Unsupported(st.line, `entity "${st.entity}" is not in the project files`)
          if (st.entity === name || stack.includes(st.entity)) throw new Unsupported(st.line, `entity "${st.entity}" instantiates itself`)
          b.instance(st, translate(st.entity, [...stack, name]).entity)
        }
      } catch (e) {
        if (!(e instanceof Unsupported)) throw e
        problems.push({ path: arch.path, line: e.line, message: e.message })
      }
    }
    b.finish()

    const { feedback, deps } = analyse(b, entity, done)
    for (const signal of feedback) {
      problems.push({ path: arch.path, line: b.drivers.get(signal)?.[0].line ?? arch.line, message: `combinational feedback: "${signal}" depends on itself` })
    }
    result.deps = deps
    circuit.components = b.components
    return result
  }

  const main = top.toLowerCase()
  if (!index.entities.has(main)) return { project: null, problems: [{ path: '', line: 0, message: `top entity "${top}" is not in the project files` }] }
  translate(main, [])
  // in reading order: by file, as given in `sources`, then by line
  const order = new Map(sources.map((s, i) => [s.path, i]))
  problems.sort((a, b) => order.get(a.path)! - order.get(b.path)! || a.line - b.line)
  return { project: problems.length ? null : { main, circuits }, problems }
}
