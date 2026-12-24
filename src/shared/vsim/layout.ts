/**
 * Geometry of a vibesim circuit: where each pin of each component type sits and a deterministic,
 * overlap-free placement of a circuit on the grid. Draws no wires and does not try to look good:
 * the user tidies the drawing with vibesim's Arrange command.
 */
import type { VsimCircuit, VsimComponent } from './model'

/** A pin of a component: offset from the component position (facing east) and width in bits. */
export interface VsimPin {
  name: string
  x: number
  y: number
  width: number
}

export interface VsimPoint {
  x: number
  y: number
}

/** A component with its position and its pins in absolute grid coordinates. */
export interface VsimPlaced {
  component: VsimComponent
  x: number
  y: number
  pins: VsimPin[]
}

export interface VsimLayout {
  /** Position of each `Input Pin`, in the order of `circuit.inputs`. */
  inputs: VsimPoint[]
  /** In the order of `circuit.components`. */
  components: VsimPlaced[]
  /** Position of each `Output Pin`, in the order of `circuit.outputs`. */
  outputs: VsimPoint[]
}

/** Vertical distance between consecutive circuit ports. */
const PORT_STEP = 4
/** Margin added around the pins of a component to get the box it reserves. */
const BOX_MARGIN = 3
/** Free space kept between two reserved boxes. */
const BOX_GAP = 4
/** A column that grows past this height is closed and the next component opens a new one. */
const COLUMN_HEIGHT = 80
/** Spacing between the ends of a `Splitter` (its `sel` property). */
export const SPLITTER_SPACING = 2

/** Number of bytes of `text` in UTF-8. */
export function utf8Length(text: string): number {
  let n = 0
  for (const ch of text) {
    const cp = ch.codePointAt(0)!
    n += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4
  }
  return n
}

/** Width of the body of a `Subcircuit` that instantiates the circuit called `name`. */
export function subcircuitWidth(name: string): number {
  return Math.min(12, Math.max(4, Math.floor(utf8Length(name) / 2) + 2))
}

/** Vertical offset of port `i` of `n` in a plexer: centred on 0, skipping the middle row when `n` is even. */
function plexerOffset(i: number, n: number): number {
  const h = Math.floor(n / 2)
  if (n % 2) return i - h
  return i < h ? i - h : i - h + 1
}

/**
 * List the pins of `c`, relative to its position.
 * `circuits` resolves the circuit a `Subcircuit` instantiates. Properties are taken as they are;
 * write.ts validates them first. Throws when a `Subcircuit` names a circuit that is not there.
 */
export function componentPins(c: VsimComponent, circuits: ReadonlyMap<string, VsimCircuit>): VsimPin[] {
  const w = c.width ?? 1
  const pin = (name: string, x: number, y: number, width = w): VsimPin => ({ name, x, y, width })
  switch (c.type) {
    case 'Input Pin':
    case 'Constant':
      return [pin('out', 0, 0)]
    case 'Output Pin':
      return [pin('in', 0, 0)]
    case 'Tunnel':
      return [pin('', 0, 0)]
    case 'AND':
    case 'OR':
    case 'XOR':
    case 'NAND':
    case 'NOR':
    case 'XNOR': {
      const n = c.inputs ?? 2
      return [pin('out', 0, 0), ...Array.from({ length: n }, (_, i) => pin(`in${i}`, -4, -(n - 1) + 2 * i))]
    }
    case 'NOT':
    case 'Buffer':
      return [pin('out', 0, 0), pin('in', -3, 0)]
    case 'Controlled Buffer':
      return [pin('out', 0, 0), pin('in', -3, 0), pin('ctrl', -2, 2, 1)]
    case 'Multiplexer': {
      const sel = c.sel ?? 1
      const n = 2 ** sel
      return [
        pin('out', 0, 0),
        pin('sel', -2, Math.floor(n / 2) + 1, sel),
        ...Array.from({ length: n }, (_, i) => pin(`in${i}`, -4, plexerOffset(i, n)))
      ]
    }
    case 'Splitter': {
      const bitmap = c.bitmap ?? []
      return [
        pin('combined', 0, 0),
        ...Array.from({ length: c.inputs ?? 0 }, (_, i) =>
          pin(`end${i}`, 2, SPLITTER_SPACING * (i + 1), bitmap.filter((end) => end === i).length)
        )
      ]
    }
    case 'Bit Extender':
      return [pin('in', -4, 0), pin('out', 0, 0, c.width2 ?? 1)]
    case 'Adder':
      return [pin('out', 0, 0), pin('A', -4, -1), pin('B', -4, 1), pin('cin', -2, -2, 1), pin('cout', -2, 2, 1)]
    case 'Subtractor':
      return [pin('out', 0, 0), pin('A', -4, -1), pin('B', -4, 1), pin('bin', -2, -2, 1), pin('bout', -2, 2, 1)]
    case 'Comparator':
      return [pin('gt', 0, -1, 1), pin('eq', 0, 0, 1), pin('lt', 0, 1, 1), pin('A', -4, -1), pin('B', -4, 1)]
    case 'D Flip-Flop':
      return [
        pin('D', 0, 1, 1),
        pin('clk', 0, 5, 1),
        pin('Q', 4, 1, 1),
        pin('nQ', 4, 5, 1),
        pin('set', 2, 0, 1),
        pin('reset', 2, 6, 1)
      ]
    case 'Register':
      return [pin('D', 0, 1), pin('en', 0, 3, 1), pin('clk', 0, 5, 1), pin('Q', 4, 1), pin('clr', 2, 6, 1)]
    case 'Subcircuit': {
      const sub = circuits.get(c.sub ?? '')
      if (!sub) throw new Error(`Subcircuit instantiates unknown circuit "${c.sub ?? ''}"`)
      const bw = subcircuitWidth(sub.name)
      // vibesim orders these pins by the position of the Input/Output Pins inside `sub`;
      // layoutCircuit places them so that this order is the declaration order
      return [
        ...sub.inputs.map((p, i) => pin(p.name, 0, 1 + 2 * i, p.width)),
        ...sub.outputs.map((p, i) => pin(p.name, bw, 1 + 2 * i, p.width))
      ]
    }
  }
}

/**
 * Place the ports and components of `circuit` on the grid, all facing east.
 * Input pins go down x = 0, components in columns to their right and output pins in one last
 * column, so no two pins of different components share a point. Same input, same result.
 */
export function layoutCircuit(circuit: VsimCircuit, circuits: ReadonlyMap<string, VsimCircuit>): VsimLayout {
  const inputs = circuit.inputs.map((_, i) => ({ x: 0, y: PORT_STEP * i }))

  // left edge of the column being filled: past the box of the input pins
  let left = BOX_MARGIN + BOX_GAP
  let top = -BOX_MARGIN
  let columnWidth = 0
  const components = circuit.components.map((component): VsimPlaced => {
    const pins = componentPins(component, circuits)
    const xs = pins.map((p) => p.x)
    const ys = pins.map((p) => p.y)
    // the origin is always part of the box; a Subcircuit also reserves its body, which is wider
    // than its pins when it has no outputs
    xs.push(0, component.type === 'Subcircuit' ? subcircuitWidth(component.sub ?? '') : 0)
    ys.push(0)
    const minX = Math.min(...xs)
    const minY = Math.min(...ys)
    const width = Math.max(...xs) - minX + 2 * BOX_MARGIN
    const height = Math.max(...ys) - minY + 2 * BOX_MARGIN

    if (top > -BOX_MARGIN && top + height > COLUMN_HEIGHT) {
      left += columnWidth + BOX_GAP
      top = -BOX_MARGIN
      columnWidth = 0
    }
    const x = left + BOX_MARGIN - minX
    const y = top + BOX_MARGIN - minY
    top += height + BOX_GAP
    columnWidth = Math.max(columnWidth, width)
    return { component, x, y, pins: pins.map((p) => ({ ...p, x: x + p.x, y: y + p.y })) }
  })

  const outputX = left + (components.length ? columnWidth + BOX_GAP : 0) + BOX_MARGIN
  const outputs = circuit.outputs.map((_, i) => ({ x: outputX, y: PORT_STEP * i }))
  return { inputs, components, outputs }
}
