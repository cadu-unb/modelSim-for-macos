/**
 * Writes a circuit model as vibesim's `.vsim` text (format `vsim 1`). Validates the model first.
 * Writes no wire records: connections are made by a `Tunnel` on top of every connected pin,
 * labelled with the wire name.
 */
import { VSIM_MAX_WIDTH, VSIM_TYPES, type VsimCircuit, type VsimComponent, type VsimProject } from './model'
import { componentPins, layoutCircuit, SPLITTER_SPACING, type VsimPlaced } from './layout'

const GATES: ReadonlySet<string> = new Set(['AND', 'OR', 'XOR', 'NAND', 'NOR', 'XNOR'])
/** Types the writer generates by itself from the ports and wires of a circuit. */
const GENERATED: ReadonlySet<string> = new Set(['Input Pin', 'Output Pin', 'Tunnel'])

/**
 * Encode a text field so it stays one whitespace-free token.
 * Every UTF-8 byte that is a control or space, `%`, `=` or not ASCII becomes `%XX`; the empty
 * text is written as a lone `%`. Example: `Input Pin` -> `Input%20Pin`.
 */
export function encodeVsimText(text: string): string {
  let out = ''
  const byte = (b: number) => {
    out += b <= 0x20 || b === 0x25 || b === 0x3d || b >= 0x7f ? '%' + b.toString(16).toUpperCase().padStart(2, '0') : String.fromCharCode(b)
  }
  for (const ch of text) {
    const cp = ch.codePointAt(0)!
    if (cp < 0x80) byte(cp)
    else if (cp < 0x800) [0xc0 | (cp >> 6), 0x80 | (cp & 0x3f)].forEach(byte)
    else if (cp < 0x10000) [0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f)].forEach(byte)
    else [0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f)].forEach(byte)
  }
  return out || '%'
}

function checkRange(what: string, value: number, min: number, max: number): void {
  if (!Number.isInteger(value) || value < min || value > max) throw new Error(`${what} must be an integer from ${min} to ${max}, got ${value}`)
}

/** Throw when the properties of `c` cannot be written; `where` names the component in the message. */
function checkComponent(c: VsimComponent, where: string): void {
  if (!(VSIM_TYPES as readonly string[]).includes(c.type)) throw new Error(`${where}: unknown component type`)
  if (GENERATED.has(c.type)) throw new Error(`${where}: this type is generated from the circuit ports and wires and cannot be listed as a component`)
  checkRange(`${where}: width`, c.width ?? 1, 1, VSIM_MAX_WIDTH)
  if (c.mode !== undefined) checkRange(`${where}: mode`, c.mode, 0, 255)
  if (GATES.has(c.type)) checkRange(`${where}: inputs`, c.inputs ?? 2, 2, 32)
  if (c.type === 'Multiplexer') checkRange(`${where}: sel`, c.sel ?? 1, 1, 24)
  if (c.type === 'Bit Extender') {
    if (c.width2 === undefined) throw new Error(`${where}: width2 is required`)
    checkRange(`${where}: width2`, c.width2, 1, VSIM_MAX_WIDTH)
  }
  if (c.type === 'D Flip-Flop' && (c.width ?? 1) !== 1) throw new Error(`${where}: a D Flip-Flop is always 1 bit wide, got width ${c.width}`)
  if (c.type === 'Constant' && (c.value ?? 0n) < 0n) throw new Error(`${where}: value cannot be negative`)
  if (c.type === 'Splitter') {
    if (c.inputs === undefined || c.bitmap === undefined) throw new Error(`${where}: inputs and bitmap are required`)
    checkRange(`${where}: inputs`, c.inputs, 1, VSIM_MAX_WIDTH)
    if (c.bitmap.length !== (c.width ?? 1)) throw new Error(`${where}: bitmap has ${c.bitmap.length} entries for width ${c.width ?? 1}`)
    for (const end of c.bitmap) checkRange(`${where}: bitmap entry`, end, 0, c.inputs - 1)
  }
}

/** Throw when `circuit` instantiates, directly or not, a circuit that is missing or that is already in `path`. */
function checkInstances(circuit: VsimCircuit, circuits: ReadonlyMap<string, VsimCircuit>, path: string[], done: Set<string>): void {
  if (done.has(circuit.name)) return
  const here = [...path, circuit.name]
  for (const c of circuit.components) {
    if (c.type !== 'Subcircuit') continue
    const sub = circuits.get(c.sub ?? '')
    if (!sub) throw new Error(`circuit "${circuit.name}": Subcircuit instantiates unknown circuit "${c.sub ?? ''}"`)
    if (here.includes(sub.name)) throw new Error(`recursive instantiation: ${[...here, sub.name].join(' -> ')}`)
    checkInstances(sub, circuits, here, done)
  }
  done.add(circuit.name)
}

/**
 * Throw an `Error` with a readable message when `project` cannot be written: missing main
 * circuit, duplicated circuit or port names, bad properties, unknown or recursive `Subcircuit`,
 * pin that the type does not have, width over 64, or a wire joining pins of different widths.
 * Returns the circuits by name.
 */
function validate(project: VsimProject): Map<string, VsimCircuit> {
  const circuits = new Map<string, VsimCircuit>()
  for (const circuit of project.circuits) {
    if (circuits.has(circuit.name)) throw new Error(`two circuits are named "${circuit.name}"`)
    circuits.set(circuit.name, circuit)
  }
  if (!circuits.has(project.main)) throw new Error(`main circuit "${project.main}" does not exist`)

  for (const circuit of project.circuits) {
    const ports = [...circuit.inputs, ...circuit.outputs]
    for (const [i, p] of ports.entries()) {
      // port names are the pin names of a Subcircuit, so they cannot repeat
      if (ports.findIndex((q) => q.name === p.name) !== i) throw new Error(`circuit "${circuit.name}": two ports are named "${p.name}"`)
      checkRange(`circuit "${circuit.name}": width of port "${p.name}"`, p.width, 1, VSIM_MAX_WIDTH)
    }
    circuit.components.forEach((c, i) => checkComponent(c, `circuit "${circuit.name}": component ${i} (${c.type})`))
  }
  const done = new Set<string>()
  for (const circuit of project.circuits) checkInstances(circuit, circuits, [], done)

  for (const circuit of project.circuits) {
    // wire name -> every pin on it, as [description, width]
    const wires = new Map<string, [string, number][]>()
    const attach = (wire: string, pin: string, width: number) => wires.set(wire, [...(wires.get(wire) ?? []), [pin, width]])
    for (const p of [...circuit.inputs, ...circuit.outputs]) attach(p.name, `port ${p.name}`, p.width)
    circuit.components.forEach((c, i) => {
      const pins = componentPins(c, circuits)
      for (const [name, wire] of Object.entries(c.pins)) {
        const pin = pins.find((p) => p.name === name)
        if (!pin) throw new Error(`circuit "${circuit.name}": component ${i} (${c.type}) has no pin "${name}"`)
        if (pin.width < 1) throw new Error(`circuit "${circuit.name}": component ${i} (${c.type}): pin "${name}" has no bits and cannot be connected`)
        attach(wire, `${c.type}.${name}`, pin.width)
      }
    })
    for (const [wire, pins] of wires) {
      if (pins.some(([, width]) => width !== pins[0][1])) {
        throw new Error(`circuit "${circuit.name}": wire "${wire}" joins pins of different widths: ${pins.map(([pin, width]) => `${width} (${pin})`).join(', ')}`)
      }
    }
  }
  return circuits
}

/** One `c` record. `props` are already formatted `key=value` fields. */
function record(type: string, x: number, y: number, facing: number, props: string[]): string {
  return ['c', encodeVsimText(type), x, y, facing, ...props].join(' ') + '\n'
}

function tunnel(x: number, y: number, facing: number, wire: string, width: number): string {
  return record('Tunnel', x, y, facing, [`width=${width}`, `label=${encodeVsimText(wire)}`])
}

/**
 * Properties of a component, in the order vibesim itself writes them.
 * Everything the type uses is written even when it equals vibesim's default, because the
 * defaults differ per type (an Adder defaults to 8 bits, a Splitter to 2).
 */
function componentProps(c: VsimComponent): string[] {
  const props: string[] = []
  if (c.type !== 'Subcircuit') props.push(`width=${c.width ?? 1}`)
  if (GATES.has(c.type)) props.push(`inputs=${c.inputs ?? 2}`)
  if (c.type === 'Splitter') props.push(`inputs=${c.inputs}`, `sel=${SPLITTER_SPACING}`)
  if (c.type === 'Multiplexer') props.push(`sel=${c.sel ?? 1}`)
  if (c.type === 'Bit Extender') props.push(`width2=${c.width2}`)
  if (c.mode !== undefined) props.push(`mode=${c.mode}`)
  if (c.type === 'Constant') props.push(`value=${(c.value ?? 0n).toString(16)}`)
  if (c.label !== undefined) props.push(`label=${encodeVsimText(c.label)}`)
  if (c.type === 'Subcircuit') props.push(`sub=${encodeVsimText(c.sub ?? '')}`)
  if (c.type === 'Splitter') props.push(`bitmap=${c.bitmap!.join(',')}`)
  return props
}

/** Records of a placed component followed by one tunnel per connected pin. */
function writeComponent(placed: VsimPlaced): string {
  const { component: c, x, y, pins } = placed
  let out = record(c.type, x, y, 0, componentProps(c))
  const xs = pins.map((p) => p.x)
  const middle = (Math.min(...xs) + Math.max(...xs)) / 2
  for (const pin of pins) {
    const wire = c.pins[pin.name]
    // a tunnel on a left-side pin faces west so its label is drawn away from the component
    if (wire !== undefined) out += tunnel(pin.x, pin.y, pin.x < middle ? 2 : 0, wire, pin.width)
  }
  return out
}

/**
 * Serialize `project` as `.vsim` text, lines ended by `\n`.
 * Deterministic: the same project always gives the same text.
 * Throws an `Error` with a readable message when the project is invalid (see `validate`).
 */
export function writeVsim(project: VsimProject): string {
  const circuits = validate(project)
  let out = `vsim 1\nmain ${encodeVsimText(project.main)}\n`
  for (const circuit of project.circuits) {
    const layout = layoutCircuit(circuit, circuits)
    out += `circuit ${encodeVsimText(circuit.name)}\n`
    circuit.inputs.forEach((p, i) => {
      const { x, y } = layout.inputs[i]
      out += record('Input Pin', x, y, 0, [`width=${p.width}`, `label=${encodeVsimText(p.name)}`])
      out += tunnel(x, y, 0, p.name, p.width)
    })
    for (const placed of layout.components) out += writeComponent(placed)
    circuit.outputs.forEach((p, i) => {
      const { x, y } = layout.outputs[i]
      out += record('Output Pin', x, y, 0, [`width=${p.width}`, `label=${encodeVsimText(p.name)}`])
      out += tunnel(x, y, 0, p.name, p.width)
    })
    out += 'end\n'
  }
  return out
}
