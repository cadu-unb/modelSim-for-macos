import { describe, it, expect } from 'vitest'
import type { VsimCircuit, VsimProject } from '@shared/vsim/model'
import { encodeVsimText, writeVsim } from '@shared/vsim/write'

const halfAdder: VsimCircuit = {
  name: 'half adder',
  inputs: [{ name: 'a', width: 1 }, { name: 'b', width: 1 }],
  outputs: [{ name: 's', width: 1 }, { name: 'c', width: 1 }],
  components: [
    { type: 'XOR', pins: { in0: 'a', in1: 'b', out: 's' } },
    { type: 'AND', pins: { in0: 'a', in1: 'b', out: 'c' } }
  ]
}
const halfAdderProject: VsimProject = { main: 'half adder', circuits: [halfAdder] }

interface Rec {
  type: string
  x: number
  y: number
  facing: number
  props: Record<string, string>
}

/** The `c` records of a `.vsim` text, with type and label still percent-encoded. */
function records(text: string): Rec[] {
  return text
    .split('\n')
    .filter((l) => l.startsWith('c '))
    .map((l) => {
      const [, type, x, y, facing, ...rest] = l.split(' ')
      return { type, x: Number(x), y: Number(y), facing: Number(facing), props: Object.fromEntries(rest.map((kv) => kv.split('='))) }
    })
}

/** Position of the tunnel labelled `label`, relative to `origin`, as "dx,dy" (one per tunnel found). */
function tunnelsAt(recs: Rec[], origin: Rec, label: string): string[] {
  return recs.filter((r) => r.type === 'Tunnel' && r.props.label === label).map((r) => `${r.x - origin.x},${r.y - origin.y}`)
}

describe('encodeVsimText', () => {
  it('escapes spaces, %, = and non-ASCII bytes', () => {
    expect(encodeVsimText('Input Pin')).toBe('Input%20Pin')
    expect(encodeVsimText('D Flip-Flop')).toBe('D%20Flip-Flop')
    expect(encodeVsimText('')).toBe('%')
    expect(encodeVsimText('a=b')).toBe('a%3Db')
    expect(encodeVsimText('50%')).toBe('50%25')
    expect(encodeVsimText('ção')).toBe('%C3%A7%C3%A3o')
    expect(encodeVsimText('€😀')).toBe('%E2%82%AC%F0%9F%98%80')
  })
})

describe('writeVsim', () => {
  it('writes a half adder with tunnels instead of wires', () => {
    const text = writeVsim(halfAdderProject)
    const lines = text.split('\n')
    expect(lines[0]).toBe('vsim 1')
    expect(lines[1]).toBe('main half%20adder')
    expect(lines[2]).toBe('circuit half%20adder')
    expect(text.endsWith('end\n')).toBe(true)
    expect(lines.filter((l) => l.startsWith('w '))).toEqual([])
    expect(lines.filter((l) => /^c XOR -?\d+ -?\d+ 0 width=1 inputs=2$/.test(l))).toHaveLength(1)
    expect(lines.filter((l) => /^c AND -?\d+ -?\d+ 0 width=1 inputs=2$/.test(l))).toHaveLength(1)

    const recs = records(text)
    const and = recs.find((r) => r.type === 'AND')!
    // every wire also has the tunnel of its port and of the XOR, so look for the ones on the AND
    expect(tunnelsAt(recs, and, 'a')).toContain('-4,-1')
    expect(tunnelsAt(recs, and, 'b')).toContain('-4,1')
    expect(tunnelsAt(recs, and, 'c')).toContain('0,0')
    expect(recs.filter((r) => r.type === 'Tunnel').every((r) => r.props.width === '1')).toBe(true)
  })

  it('places the ports in declaration order and never puts two components on one point', () => {
    const recs = records(writeVsim(halfAdderProject))
    const inputs = recs.filter((r) => r.type === 'Input%20Pin')
    const outputs = recs.filter((r) => r.type === 'Output%20Pin')
    expect(inputs.map((r) => [r.props.label, r.x, r.y])).toEqual([['a', 0, 0], ['b', 0, 4]])
    expect(outputs.map((r) => [r.props.label, r.y])).toEqual([['s', 0], ['c', 4]])
    expect(outputs[0].x).toBe(outputs[1].x)
    const others = recs.filter((r) => r.type !== 'Tunnel')
    expect(Math.max(...others.map((r) => r.x))).toBe(outputs[0].x)
    // a tunnel shares its point only with tunnels of the same wire
    const byPoint = new Map<string, Set<string>>()
    for (const r of recs.filter((t) => t.type === 'Tunnel')) {
      const key = `${r.x},${r.y}`
      byPoint.set(key, (byPoint.get(key) ?? new Set()).add(r.props.label))
    }
    expect([...byPoint.values()].every((labels) => labels.size === 1)).toBe(true)
  })

  it('lays out the pins of a 4-input multiplexer', () => {
    const text = writeVsim({
      main: 'm',
      circuits: [{
        name: 'm',
        inputs: [{ name: 's', width: 2 }],
        outputs: [{ name: 'y', width: 8 }],
        components: [{ type: 'Multiplexer', width: 8, sel: 2, pins: { in0: 'd0', in1: 'd1', in2: 'd2', in3: 'd3', sel: 's', out: 'y' } }]
      }]
    })
    expect(text).toMatch(/^c Multiplexer -?\d+ -?\d+ 0 width=8 sel=2$/m)
    const recs = records(text)
    const mux = recs.find((r) => r.type === 'Multiplexer')!
    expect(['d0', 'd1', 'd2', 'd3'].map((l) => tunnelsAt(recs, mux, l))).toEqual([['-4,-2'], ['-4,-1'], ['-4,1'], ['-4,2']])
    expect(tunnelsAt(recs, mux, 's')).toContain('-2,3')
    expect(recs.find((r) => r.type === 'Tunnel' && r.props.label === 's' && r.x === mux.x - 2)!.props.width).toBe('2')
  })

  it('puts the outputs of a subcircuit at the width given by the circuit name', () => {
    const fullAdder: VsimCircuit = {
      name: 'full adder',
      inputs: [{ name: 'a', width: 1 }, { name: 'b', width: 1 }, { name: 'cin', width: 1 }],
      outputs: [{ name: 's', width: 1 }, { name: 'cout', width: 1 }],
      components: [{ type: 'Adder', width: 1, pins: { A: 'a', B: 'b', cin: 'cin', out: 's', cout: 'cout' } }]
    }
    const top: VsimCircuit = {
      name: 'top',
      inputs: [{ name: 'x', width: 1 }, { name: 'y', width: 1 }],
      outputs: [{ name: 'sum', width: 1 }, { name: 'carry', width: 1 }],
      components: [
        { type: 'Constant', value: 0n, pins: { out: 'zero' } },
        { type: 'Subcircuit', sub: 'full adder', pins: { a: 'x', b: 'y', cin: 'zero', s: 'sum', cout: 'carry' } }
      ]
    }
    const text = writeVsim({ main: 'top', circuits: [top, fullAdder] })
    expect(text).toMatch(/^c Subcircuit -?\d+ -?\d+ 0 sub=full%20adder$/m)
    expect(text).toMatch(/^c Constant -?\d+ -?\d+ 0 width=1 value=0$/m)
    const recs = records(text.slice(0, text.indexOf('end\n')))
    const sub = recs.find((r) => r.type === 'Subcircuit')!
    expect(tunnelsAt(recs, sub, 'sum')).toContain('7,1')
    expect(tunnelsAt(recs, sub, 'carry')).toContain('7,3')
    expect(tunnelsAt(recs, sub, 'x')).toContain('0,1')
    expect(tunnelsAt(recs, sub, 'zero')).toContain('0,5')
  })

  it('writes the splitter ends with the widths given by the bitmap', () => {
    const text = writeVsim({
      main: 'sp',
      circuits: [{
        name: 'sp',
        inputs: [{ name: 'bus', width: 4 }],
        outputs: [{ name: 'lo', width: 3 }, { name: 'hi', width: 1 }],
        components: [{ type: 'Splitter', width: 4, inputs: 2, bitmap: [0, 0, 0, 1], pins: { combined: 'bus', end0: 'lo', end1: 'hi' } }]
      }]
    })
    expect(text).toMatch(/^c Splitter -?\d+ -?\d+ 0 width=4 inputs=2 sel=2 bitmap=0,0,0,1$/m)
    const recs = records(text)
    const sp = recs.find((r) => r.type === 'Splitter')!
    expect(tunnelsAt(recs, sp, 'lo')).toContain('2,2')
    expect(tunnelsAt(recs, sp, 'hi')).toContain('2,4')
  })

  it('is deterministic', () => {
    expect(writeVsim(halfAdderProject)).toBe(writeVsim(halfAdderProject))
  })

  it('rejects a wire joining pins of different widths, naming the wire', () => {
    const bad: VsimProject = {
      main: 'bad',
      circuits: [{
        name: 'bad',
        inputs: [{ name: 'bus', width: 4 }],
        outputs: [],
        components: [{ type: 'NOT', width: 1, pins: { in: 'bus', out: 'n' } }]
      }]
    }
    expect(() => writeVsim(bad)).toThrow(/wire "bus".*4.*1/)
  })

  it('rejects unknown and recursive subcircuits', () => {
    const inst = (name: string, sub: string): VsimCircuit => ({ name, inputs: [], outputs: [], components: [{ type: 'Subcircuit', sub, pins: {} }] })
    expect(() => writeVsim({ main: 'a', circuits: [inst('a', 'ghost')] })).toThrow(/unknown circuit "ghost"/)
    expect(() => writeVsim({ main: 'a', circuits: [inst('a', 'b'), inst('b', 'a')] })).toThrow(/recursive/)
    expect(() => writeVsim({ main: 'a', circuits: [inst('a', 'a')] })).toThrow(/recursive/)
  })

  it('rejects widths over 64', () => {
    const wide = (width: number): VsimProject => ({
      main: 'w',
      circuits: [{ name: 'w', inputs: [], outputs: [], components: [{ type: 'NOT', width, pins: {} }] }]
    })
    expect(() => writeVsim(wide(64))).not.toThrow()
    expect(() => writeVsim(wide(65))).toThrow(/width.*65/)
    expect(() => writeVsim({ main: 'w', circuits: [{ name: 'w', inputs: [{ name: 'p', width: 65 }], outputs: [], components: [] }] })).toThrow(/65/)
  })

  it('rejects a missing main, duplicated circuits and pins the type does not have', () => {
    expect(() => writeVsim({ main: 'nope', circuits: [halfAdder] })).toThrow(/main circuit "nope"/)
    expect(() => writeVsim({ main: 'half adder', circuits: [halfAdder, halfAdder] })).toThrow(/two circuits/)
    expect(() =>
      writeVsim({ main: 'p', circuits: [{ name: 'p', inputs: [], outputs: [], components: [{ type: 'AND', pins: { in2: 'x' } }] }] })
    ).toThrow(/no pin "in2"/)
  })
})
