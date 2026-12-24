import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import type { VsimCircuit, VsimComponent } from '@shared/vsim/model'
import { SYNTHESIZED_PATH, translateSynthesized } from '@shared/vsim/synthesized'
import { translateVhdl } from '@shared/vsim/translate'
import { writeVsim } from '@shared/vsim/write'

const HEADER = 'library ieee;\nuse ieee.std_logic_1164.all;\n'

const HALF_ADDER = `${HEADER}
entity half_adder is
  port (a, b : in std_logic; s, c : out std_logic);
end entity;
architecture rtl of half_adder is
begin
  s <= a xor b;
  c <= a and b;
end architecture;
`

const FULL_ADDER = `${HEADER}
entity full_adder is
  port (a, b, cin : in std_logic; s, cout : out std_logic);
end entity;
architecture rtl of full_adder is
  signal s1, c1, c2 : std_logic;
begin
  ha1 : entity work.half_adder port map (a => a, b => b, s => s1, c => c1);
  ha2 : entity work.half_adder port map (a => s1, b => cin, s => s, c => c2);
  cout <= c1 or c2;
end architecture;
`

/** Entity `t` with the given port list and architecture body (declarations before `begin` in `decls`). */
function unit(ports: string, body: string, decls = ''): string {
  return `${HEADER}entity t is\n  port (${ports});\nend entity;\narchitecture rtl of t is\n${decls}\nbegin\n${body}\nend architecture;\n`
}

/** Translate one file whose top is `t`, expecting no problems, and return the circuit of `t`. */
function circuitOf(text: string): VsimCircuit {
  const { project, problems } = translateVhdl([{ path: '/p/t.vhd', text }], 't')
  expect(problems).toEqual([])
  expect(() => writeVsim(project!)).not.toThrow()
  return project!.circuits[0]
}

const ofType = (c: VsimCircuit, type: string): VsimComponent[] => c.components.filter((x) => x.type === type)

describe('translateVhdl', () => {
  it('turns a half adder into one XOR and one AND', () => {
    const { project, problems } = translateVhdl([{ path: '/p/half_adder.vhd', text: HALF_ADDER }], 'half_adder')
    expect(problems).toEqual([])
    expect(project!.main).toBe('half_adder')
    const [circuit] = project!.circuits
    expect(circuit.inputs).toEqual([{ name: 'a', width: 1 }, { name: 'b', width: 1 }])
    expect(circuit.outputs).toEqual([{ name: 's', width: 1 }, { name: 'c', width: 1 }])
    expect(circuit.components).toEqual([
      { type: 'XOR', width: 1, inputs: 2, pins: { in0: 'a', in1: 'b', out: 's' } },
      { type: 'AND', width: 1, inputs: 2, pins: { in0: 'a', in1: 'b', out: 'c' } }
    ])
    expect(() => writeVsim(project!)).not.toThrow()
    expect(writeVsim(project!)).toContain('circuit half_adder\n')
  })

  it('keeps the hierarchy: a full adder made of two half adders', () => {
    const sources = [
      { path: '/p/full_adder.vhd', text: FULL_ADDER },
      { path: '/p/half_adder.vhd', text: HALF_ADDER }
    ]
    const { project, problems } = translateVhdl(sources, 'Full_Adder')
    expect(problems).toEqual([])
    expect(project!.main).toBe('full_adder')
    expect(project!.circuits.map((c) => c.name)).toEqual(['full_adder', 'half_adder'])
    const top = project!.circuits[0]
    expect(top.components).toEqual([
      { type: 'Subcircuit', sub: 'half_adder', label: 'ha1', pins: { a: 'a', b: 'b', s: 's1', c: 'c1' } },
      { type: 'Subcircuit', sub: 'half_adder', label: 'ha2', pins: { a: 's1', b: 'cin', s: 's', c: 'c2' } },
      { type: 'OR', width: 1, inputs: 2, pins: { in0: 'c1', in1: 'c2', out: 'cout' } }
    ])
    expect(() => writeVsim(project!)).not.toThrow()
  })

  it('accepts component instantiation by position, with an output left open', () => {
    const text = unit(
      'x, y : in std_logic; z : out std_logic',
      '  u1 : half_adder port map (x, y, z, open);',
      '  component half_adder is port (a, b : in std_logic; s, c : out std_logic); end component;'
    )
    const { project, problems } = translateVhdl([{ path: '/p/t.vhd', text }, { path: '/p/h.vhd', text: HALF_ADDER }], 't')
    expect(problems).toEqual([])
    expect(project!.circuits[0].components).toEqual([{ type: 'Subcircuit', sub: 'half_adder', label: 'u1', pins: { a: 'x', b: 'y', s: 'z' } }])
    expect(() => writeVsim(project!)).not.toThrow()
  })

  it('turns with/select into one Multiplexer, filling the inputs no choice names with others', () => {
    const c = circuitOf(
      unit(
        'a, b, c : in std_logic_vector(3 downto 0); sel : in std_logic_vector(1 downto 0); y : out std_logic_vector(3 downto 0)',
        '  with sel select y <= a when "00", b when "01", c when others;'
      )
    )
    expect(c.components).toEqual([{ type: 'Multiplexer', width: 4, sel: 2, pins: { sel: 'sel', out: 'y', in0: 'a', in1: 'b', in2: 'c', in3: 'c' } }])
  })

  it('turns slices and concatenation into Splitters with explicit bitmaps', () => {
    const c = circuitOf(unit('a, b : in std_logic_vector(7 downto 0); y : out std_logic_vector(7 downto 0)', '  y <= a(7 downto 4) & b(3 downto 0);'))
    expect(c.outputs).toEqual([{ name: 'y', width: 8 }])
    expect(c.components).toEqual([
      { type: 'Splitter', width: 8, inputs: 2, bitmap: [1, 1, 1, 1, 0, 0, 0, 0], pins: { combined: 'a', end0: 'n1' } },
      { type: 'Splitter', width: 8, inputs: 2, bitmap: [0, 0, 0, 0, 1, 1, 1, 1], pins: { combined: 'b', end0: 'n2' } },
      // end 0 is the low half (from b), end 1 the high half (from a)
      { type: 'Splitter', width: 8, inputs: 2, bitmap: [0, 0, 0, 0, 1, 1, 1, 1], pins: { combined: 'y', end0: 'n2', end1: 'n1' } }
    ])
  })

  it('refuses a combinational process and an inout port, with file and line', () => {
    const text = [
      'library ieee;', // 1
      'use ieee.std_logic_1164.all;',
      '/* a block comment',
      '   over two lines */',
      'entity bad is', // 5
      '  port (',
      '    clk : in std_logic;',
      '    d : inout std_logic; -- line 8',
      '    q : out std_logic',
      '  );', // 10
      'end entity;',
      'architecture rtl of bad is',
      'begin',
      '  reg : process (clk)', // 14
      '  begin',
      '    q <= clk;',
      '  end process;',
      'end architecture;'
    ].join('\n')
    const { project, problems } = translateVhdl([{ path: '/p/bad.vhd', text }], 'bad')
    expect(project).toBeNull()
    expect(problems).toHaveLength(2)
    expect(problems.map((p) => [p.path, p.line])).toEqual([
      ['/p/bad.vhd', 8],
      ['/p/bad.vhd', 14]
    ])
    expect(problems[0].message).toMatch(/inout/)
    expect(problems[1].message).toMatch(/combinational process/)
  })

  it('merges chained operators into one gate and maps not, literals and copies', () => {
    const c = circuitOf(
      unit(
        'a, b, c : in std_logic; v : in std_logic_vector(3 downto 0); y, z, k : out std_logic; w, m : out std_logic_vector(3 downto 0)',
        ['  y <= a and b and c after 2 ns;', '  z <= not (a nor b);', '  k <= a;', '  w <= v xor x"A";', "  m <= (others => '1');"].join('\n')
      )
    )
    expect(c.components).toEqual([
      { type: 'AND', width: 1, inputs: 3, pins: { in0: 'a', in1: 'b', in2: 'c', out: 'y' } },
      { type: 'NOR', width: 1, inputs: 2, pins: { in0: 'a', in1: 'b', out: 'n1' } },
      { type: 'NOT', width: 1, pins: { in: 'n1', out: 'z' } },
      { type: 'Buffer', width: 1, pins: { in: 'a', out: 'k' } },
      { type: 'Constant', width: 4, value: 10n, pins: { out: 'n2' } },
      { type: 'XOR', width: 4, inputs: 2, pins: { in0: 'v', in1: 'n2', out: 'w' } },
      { type: 'Constant', width: 4, value: 15n, pins: { out: 'm' } }
    ])
  })

  it('turns when/else into a chain of Multiplexers, the first condition winning', () => {
    const c = circuitOf(
      unit(
        'a, b, c : in std_logic_vector(3 downto 0); en : in std_logic; op : in std_logic_vector(1 downto 0); y : out std_logic_vector(3 downto 0)',
        '  y <= a when en = \'0\' else b when op = "10" else c;'
      )
    )
    const muxes = ofType(c, 'Multiplexer')
    expect(muxes).toHaveLength(2)
    // the last one written is the first condition: it picks `a` over the result of the inner one
    const [inner, outer] = muxes
    expect(inner.pins).toMatchObject({ in0: 'c', in1: 'b' })
    expect(outer.pins).toMatchObject({ in0: inner.pins.out, in1: 'a', out: 'y' })
    // en = '0' is a NOT; op = "10" is the eq output of a Comparator against a Constant
    expect(ofType(c, 'NOT')).toEqual([{ type: 'NOT', width: 1, pins: { in: 'en', out: outer.pins.sel } }])
    const [comparator] = ofType(c, 'Comparator')
    expect(comparator).toMatchObject({ width: 2, mode: 0, pins: { A: 'op', eq: inner.pins.sel } })
    expect(ofType(c, 'Constant')).toEqual([{ type: 'Constant', width: 2, value: 2n, pins: { out: comparator.pins.B } }])
  })

  it('joins a signal driven bit by bit and does not take a ripple carry for feedback', () => {
    const text = unit(
      'a, b : in std_logic_vector(1 downto 0); s : out std_logic_vector(1 downto 0); cout : out std_logic',
      [
        "  c(0) <= '0';",
        '  fa0 : entity work.full_adder port map (a => a(0), b => b(0), cin => c(0), s => s(0), cout => c(1));',
        '  fa1 : entity work.full_adder port map (a => a(1), b => b(1), cin => c(1), s => s(1), cout => c(2));',
        '  cout <= c(2);'
      ].join('\n'),
      '  signal c : std_logic_vector(2 downto 0);'
    )
    const sources = [
      { path: '/p/t.vhd', text },
      { path: '/p/full_adder.vhd', text: FULL_ADDER },
      { path: '/p/half_adder.vhd', text: HALF_ADDER }
    ]
    const { project, problems } = translateVhdl(sources, 't')
    expect(problems).toEqual([])
    expect(project!.circuits.map((c) => c.name)).toEqual(['t', 'full_adder', 'half_adder'])
    const top = project!.circuits[0]
    expect(ofType(top, 'Subcircuit').map((x) => x.label)).toEqual(['fa0', 'fa1'])
    // the three drivers of c are joined by one Splitter whose combined side is c
    const join = top.components.find((x) => x.type === 'Splitter' && x.pins.combined === 'c' && x.inputs === 3)
    expect(join?.bitmap).toEqual([0, 1, 2])
    expect(() => writeVsim(project!)).not.toThrow()
  })

  it('ignores units the top does not use, such as a testbench with a process', () => {
    const tb = `${HEADER}entity tb is end entity;\narchitecture sim of tb is\n  signal a, b, s, c : std_logic;\nbegin\n  dut : entity work.half_adder port map (a, b, s, c);\n  process begin a <= '0'; wait for 10 ns; wait; end process;\nend architecture;\n`
    const { project, problems } = translateVhdl([{ path: '/p/tb.vhd', text: tb }, { path: '/p/half_adder.vhd', text: HALF_ADDER }], 'half_adder')
    expect(problems).toEqual([])
    expect(project!.circuits.map((c) => c.name)).toEqual(['half_adder'])
  })

  it('resolves vector widths from integer generics with a default', () => {
    const text = `${HEADER}entity t is\n  generic (n : integer := 8);\n  port (a : in std_logic_vector(n - 1 downto 0); y : out std_logic_vector(n - 1 downto 0));\nend entity;\narchitecture rtl of t is\nbegin\n  y <= not a;\nend architecture;\n`
    expect(circuitOf(text).components).toEqual([{ type: 'NOT', width: 8, pins: { in: 'a', out: 'y' } }])
  })

  it('lists every unsupported construct at once', () => {
    const text = unit(
      'a, b : in std_logic_vector(3 downto 0); r : in std_logic_vector(0 to 3); y, z, w, q, f : out std_logic_vector(3 downto 0)',
      [
        '  y <= a * b;', // 9
        '  z <= a sll 1;', // 10
        '  w <= "ZZZZ";', // 11
        '  u1 : entity work.missing port map (a => a, y => q);', // 12
        '  g : for i in 0 to 3 generate', // 13
        '    q(i) <= a(i);',
        '  end generate;',
        '  f <= f and a;' // 16
      ].join('\n'),
      '  type state is (idle, run);' // 7
    )
    const { project, problems } = translateVhdl([{ path: '/p/t.vhd', text }], 't')
    expect(project).toBeNull()
    expect(problems.map((p) => p.line)).toEqual([4, 7, 9, 10, 11, 12, 13, 16])
    expect(problems.every((p) => p.path === '/p/t.vhd')).toBe(true)
    expect(problems[0].message).toMatch(/"to" ranges/)
    expect(problems[2].message).toMatch(/multiplication/)
    expect(problems[3].message).toMatch(/shift/)
    expect(problems[5].message).toMatch(/"missing" is not in the project files/)
    expect(problems[6].message).toMatch(/generate/)
    expect(problems[7].message).toMatch(/feedback: "f"/)
  })

  it('refuses a generic map that changes the default and a top that does not exist', () => {
    const sub = `${HEADER}entity inv is\n  generic (n : integer := 4);\n  port (a : in std_logic_vector(n - 1 downto 0); y : out std_logic_vector(n - 1 downto 0));\nend entity;\narchitecture rtl of inv is\nbegin\n  y <= not a;\nend architecture;\n`
    const top = (n: number) => unit('a : in std_logic_vector(3 downto 0); y : out std_logic_vector(3 downto 0)', `  u : entity work.inv generic map (n => ${n}) port map (a => a, y => y);`)
    const run = (n: number) => translateVhdl([{ path: '/p/t.vhd', text: top(n) }, { path: '/p/inv.vhd', text: sub }], 't')
    expect(run(4).problems).toEqual([])
    expect(run(8).project).toBeNull()
    expect(run(8).problems).toMatchObject([{ path: '/p/t.vhd', line: 9 }])
    expect(translateVhdl([{ path: '/p/inv.vhd', text: sub }], 'nothing')).toMatchObject({ project: null, problems: [{ message: expect.stringMatching(/top entity/) }] })
  })

  /** Entity `t` with a clock, a 4-bit `d` and a 4-bit `q` driven by the process `body`. */
  const clocked = (body: string, ports = 'clk, rst, en : in std_logic') =>
    unit(`${ports}; d : in std_logic_vector(3 downto 0); q : out std_logic_vector(3 downto 0)`, body)

  it('translates the counter of examples/counter into a Register fed by an Adder', () => {
    const path = resolve(__dirname, '../../examples/counter/counter.vhd')
    const { project, problems } = translateVhdl([{ path, text: readFileSync(path, 'utf8') }], 'counter')
    expect(problems).toEqual([])
    expect(() => writeVsim(project!)).not.toThrow()
    const [c] = project!.circuits
    const [adder] = ofType(c, 'Adder')
    const [register] = ofType(c, 'Register')
    expect(ofType(c, 'Adder')).toHaveLength(1)
    expect(ofType(c, 'Register')).toHaveLength(1)
    expect(adder).toMatchObject({ width: 8, pins: { A: 'cnt' } })
    expect(register).toMatchObject({ width: 8, mode: 0, pins: { clk: 'clk', Q: 'cnt' } })
    expect(register.pins.clr).toBeUndefined()
    // the synchronous reset picks zero over cnt + 1 and loads even when en is 0
    const mux = c.components.find((x) => x.type === 'Multiplexer' && x.pins.out === register.pins.D)
    expect(mux).toMatchObject({ width: 8, sel: 1, pins: { in0: adder.pins.out, sel: 'rst' } })
    expect(c.components).toContainEqual({ type: 'Constant', width: 8, value: 0n, pins: { out: mux!.pins.in1 } })
    expect(c.components).toContainEqual({ type: 'OR', width: 1, inputs: 2, pins: { in0: 'rst', in1: 'en', out: register.pins.en } })
    expect(c.components).toContainEqual({ type: 'Buffer', width: 8, pins: { in: 'cnt', out: 'count' } })
    // tc compares cnt with all ones
    const [comparator] = ofType(c, 'Comparator')
    expect(c.components).toContainEqual({ type: 'Constant', width: 8, value: 255n, pins: { out: comparator.pins.B } })
  })

  it('puts a NOT before clr for an asynchronous reset active in 0', () => {
    const c = circuitOf(
      clocked(
        ['  process (clk, rst)', '  begin', "    if rst = '0' then", "      q <= (others => '0');", '    elsif rising_edge(clk) then', '      q <= d;', '    end if;', '  end process;'].join('\n')
      )
    )
    const [not] = ofType(c, 'NOT')
    expect(not).toMatchObject({ width: 1, pins: { in: 'rst' } })
    expect(ofType(c, 'Register')).toEqual([{ type: 'Register', width: 4, mode: 0, pins: { D: 'd', clk: 'clk', Q: 'q', clr: not.pins.out } }])
  })

  it('connects a reset active in 1 and an enable straight to the Register', () => {
    const c = circuitOf(
      clocked(
        [
          '  process (clk, rst)',
          '  begin',
          "    if rst = '1' then",
          '      q <= "0000";',
          "    elsif clk'event and clk = '1' then",
          "      if en = '1' then",
          '        q <= d;',
          '      end if;',
          '    end if;',
          '  end process;'
        ].join('\n')
      )
    )
    expect(c.components).toEqual([{ type: 'Register', width: 4, mode: 0, pins: { D: 'd', clk: 'clk', Q: 'q', en: 'en', clr: 'rst' } }])
  })

  it('makes a Register of mode 1 for falling_edge, also for a 1-bit signal', () => {
    const c = circuitOf(
      unit('clk, a : in std_logic; d : in std_logic_vector(3 downto 0); q : out std_logic_vector(3 downto 0); b : out std_logic', '  process (clk) begin\n    if falling_edge(clk) then\n      q <= d;\n      b <= a;\n    end if;\n  end process;')
    )
    expect(c.components).toEqual([
      { type: 'Register', width: 4, mode: 1, pins: { D: 'd', clk: 'clk', Q: 'q' } },
      { type: 'Register', width: 1, mode: 1, pins: { D: 'a', clk: 'clk', Q: 'b' } }
    ])
  })

  it('compares unsigned values with a Comparator of mode 0, using lt', () => {
    const c = circuitOf(unit('a, b : in unsigned(3 downto 0); y : out std_logic', "  y <= '1' when a < b else '0';"))
    const [comparator] = ofType(c, 'Comparator')
    expect(ofType(c, 'Comparator')).toHaveLength(1)
    expect(comparator).toMatchObject({ width: 4, mode: 0, pins: { A: 'a', B: 'b' } })
    expect(comparator.pins.gt).toBeUndefined()
    expect(comparator.pins.eq).toBeUndefined()
    expect(ofType(c, 'Multiplexer')).toMatchObject([{ width: 1, sel: 1, pins: { sel: comparator.pins.lt, out: 'y' } }])
  })

  it('compares signed values in mode 1 and joins gt and eq for >=', () => {
    const c = circuitOf(unit('a : in signed(3 downto 0); b : in std_logic_vector(3 downto 0); y, z : out std_logic', "  y <= '1' when a >= signed(b) else '0';\n  z <= '1' when unsigned(b) /= 3 else '0';"))
    const [first, second] = ofType(c, 'Comparator')
    expect(first).toMatchObject({ width: 4, mode: 1, pins: { A: 'a', B: 'b' } })
    expect(ofType(c, 'OR')).toMatchObject([{ width: 1, inputs: 2, pins: { in0: first.pins.gt, in1: first.pins.eq } }])
    expect(second).toMatchObject({ width: 4, mode: 0, pins: { A: 'b' } })
    expect(c.components).toContainEqual({ type: 'Constant', width: 4, value: 3n, pins: { out: second.pins.B } })
    expect(ofType(c, 'NOT')).toMatchObject([{ pins: { in: second.pins.eq } }])
  })

  it('maps +, -, to_unsigned and resize to Adder, Subtractor, Constant and Bit Extender', () => {
    const c = circuitOf(
      unit(
        'a, b : in unsigned(3 downto 0); s : in signed(3 downto 0); y, z, k : out unsigned(3 downto 0); w : out unsigned(7 downto 0); x : out signed(7 downto 0)',
        ['  y <= a + b;', '  z <= a - 1;', '  k <= to_unsigned(5, 4);', '  w <= resize(a, 8);', '  x <= resize(s, 8);'].join('\n')
      )
    )
    expect(c.components).toEqual([
      { type: 'Adder', width: 4, pins: { A: 'a', B: 'b', out: 'y' } },
      { type: 'Constant', width: 4, value: 1n, pins: { out: 'n1' } },
      { type: 'Subtractor', width: 4, pins: { A: 'a', B: 'n1', out: 'z' } },
      { type: 'Constant', width: 4, value: 5n, pins: { out: 'k' } },
      { type: 'Bit Extender', width: 4, width2: 8, mode: 0, pins: { in: 'a', out: 'w' } },
      { type: 'Bit Extender', width: 4, width2: 8, mode: 2, pins: { in: 's', out: 'x' } }
    ])
  })

  it('refuses a combinational process with case, at the line of the process', () => {
    const text = unit(
      'sel : in std_logic; a, b : in std_logic; y : out std_logic',
      ['  process (all)', '  begin', '    case sel is', "      when '0' => y <= a;", '      when others => y <= b;', '    end case;', '  end process;'].join('\n') // process at line 9
    )
    const { project, problems } = translateVhdl([{ path: '/p/t.vhd', text }], 't')
    expect(project).toBeNull()
    expect(problems).toHaveLength(1)
    expect(problems[0]).toMatchObject({ path: '/p/t.vhd', line: 9 })
    expect(problems[0].message).toMatch(/combinational process/)
    expect(problems[0].message).toMatch(/synthesized mode/)
  })

  it('refuses what the register template and the arithmetic leave out', () => {
    const body = [
      '  process (clk, rst)', // 9
      '  begin',
      "    if rst = '1' then",
      '      q <= "1111";', // 12: reset to a value other than zero
      '    elsif rising_edge(clk) then',
      '      q <= d;',
      '    end if;',
      '  end process;',
      '  process (clk)', // 17
      '  begin',
      '    if rising_edge(clk) then',
      '      for i in 0 to 3 loop', // 20
      '        r(i) <= d(i);',
      '      end loop;',
      '    end if;',
      '  end process;',
      '  w <= resize(d, 2);', // 25: resize that narrows
      '  v <= d + w;', // 26: operands of different widths
      "  f <= f + 1 when en = '1' else f;" // 27: feedback through an Adder
    ].join('\n')
    const decls = '  signal r, f : std_logic_vector(3 downto 0); signal w : std_logic_vector(1 downto 0); signal v : std_logic_vector(3 downto 0); signal i1 : std_logic := \'1\';' // 7: initial value
    const text = unit('clk, rst, en : in std_logic; d : in std_logic_vector(3 downto 0); q : out std_logic_vector(3 downto 0)', body, decls)
    const { project, problems } = translateVhdl([{ path: '/p/t.vhd', text }], 't')
    expect(project).toBeNull()
    expect(problems.map((p) => p.line)).toEqual([7, 12, 20, 25, 26, 27])
    expect(problems[0].message).toMatch(/initial value other than zero/)
    expect(problems[1].message).toMatch(/other than zero/)
    expect(problems[2].message).toMatch(/"loop" inside a process/)
    expect(problems[3].message).toMatch(/resize from 4 to 2/)
    expect(problems[4].message).toMatch(/4 and 2 bits wide/)
    expect(problems[5].message).toMatch(/feedback: "f"/)
  })
})

describe('translateSynthesized', () => {
  const NUMERIC = `${HEADER}use ieee.numeric_std.all;\n`
  // what `ghdl synth --out=raw-vhdl` (GHDL 5.0.1) writes for examples/counter
  const COUNTER = `${NUMERIC}
entity counter is
  port (
    clk : in std_logic;
    rst : in std_logic;
    en : in std_logic;
    count : out std_logic_vector (7 downto 0);
    tc : out std_logic);
end entity counter;

architecture rtl of counter is
  signal cnt : std_logic_vector (7 downto 0);
  signal n7 : std_logic_vector (7 downto 0);
  signal n8 : std_logic_vector (7 downto 0);
  signal n10 : std_logic_vector (7 downto 0);
  signal n15 : std_logic;
  signal n16 : std_logic;
  signal n18 : std_logic_vector (7 downto 0) := "00000000";
begin
  count <= cnt;
  tc <= n16;
  -- counter.vhd:17:10
  cnt <= n18; -- (isignal)
  -- counter.vhd:25:20
  n7 <= std_logic_vector (unsigned (cnt) + unsigned'("00000001"));
  -- counter.vhd:24:7
  n8 <= cnt when en = '0' else n7;
  -- counter.vhd:22:7
  n10 <= n8 when rst = '0' else "00000000";
  -- counter.vhd:31:25
  n15 <= '1' when cnt = "11111111" else '0';
  -- counter.vhd:31:16
  n16 <= '0' when n15 = '0' else '1';
  -- counter.vhd:21:5
  process (clk)
  begin
    if rising_edge (clk) then
      n18 <= n10;
    end if;
  end process;
end rtl;
`

  /** Entity `t` as GHDL would write it: `decls` before `begin`, `body` after. */
  const synthesized = (ports: string, decls: string, body: string) =>
    `${NUMERIC}entity t is\n  port (\n${ports});\nend entity t;\n\narchitecture rtl of t is\n${decls}\nbegin\n${body}\nend rtl;\n`

  it('translates the synthesized counter into a register, an adder, a comparator and multiplexers', () => {
    const { project, problems } = translateSynthesized(COUNTER, 'counter')
    expect(problems).toEqual([])
    const [circuit] = project!.circuits
    expect(ofType(circuit, 'Register')).toHaveLength(1)
    expect(ofType(circuit, 'Adder')).toHaveLength(1)
    expect(ofType(circuit, 'Comparator')).toHaveLength(1)
    expect(ofType(circuit, 'Multiplexer').length).toBeGreaterThan(0)
    expect(() => writeVsim(project!)).not.toThrow()
  })

  it('reads a qualified expression as its literal', () => {
    const text = synthesized('    a : in std_logic_vector (3 downto 0);\n    y : out std_logic_vector (3 downto 0)', '', `  y <= std_logic_vector (signed (a) - signed'("0011"));`)
    const { project, problems } = translateSynthesized(text, 't')
    expect(problems).toEqual([])
    const [circuit] = project!.circuits
    expect(ofType(circuit, 'Subtractor')).toHaveLength(1)
    expect(ofType(circuit, 'Constant')).toMatchObject([{ width: 4, value: 3n }])
  })

  it('turns "with ... select" over three bits into one Multiplexer with sel=3', () => {
    const ports = '    op : in std_logic_vector (1 downto 0);\n    t : in std_logic_vector (3 downto 0);\n    n3 : in std_logic;\n    n6 : in std_logic;\n    n9 : in std_logic;\n    n12 : in std_logic;\n    y : out std_logic;\n    z : out std_logic_vector (3 downto 0)'
    const decls = ['n5', 'n8', 'n11', 'n14', 'n16', 'n17', 'n18', 'n19'].map((n) => `  signal ${n} : std_logic;`).join('\n') +
      '\n  signal n13 : std_logic_vector (2 downto 0);\n  signal n20 : std_logic_vector (3 downto 0);'
    const body = `  y <= n14;
  z <= n20;
  n5 <= '1' when op = "00" else '0';
  n8 <= '1' when op = "01" else '0';
  n11 <= '1' when op = "10" else '0';
  n13 <= n11 & n8 & n5;
  -- mix.vhd:10:5
  with n13 select n14 <=
    n9 when "100",
    n6 when "010",
    n3 when "001",
    n12 when others;
  -- mix.vhd:17:41
  n16 <= t (3);
  n17 <= t (2);
  n18 <= t (1);
  n19 <= t (0);
  n20 <= n19 & n18 & n17 & n16;`
    const { project, problems } = translateSynthesized(synthesized(ports, decls, body), 't')
    expect(problems).toEqual([])
    const [circuit] = project!.circuits
    expect(ofType(circuit, 'Multiplexer').filter((m) => m.sel === 3)).toHaveLength(1)
    expect(() => writeVsim(project!)).not.toThrow()
  })

  it('accepts a vector subtype and a signal that starts at zero', () => {
    const decls = "  subtype typwrap_y is std_logic_vector (3 downto 0);\n  signal wrap_y : typwrap_y;\n  signal z : std_logic := '0';"
    const text = synthesized('    a : in std_logic_vector (3 downto 0);\n    y : out std_logic_vector (3 downto 0)', decls, '  wrap_y <= not a;\n  y <= wrap_y;')
    const { project, problems } = translateSynthesized(text, 't')
    expect(problems).toEqual([])
    expect(ofType(project!.circuits[0], 'NOT')).toMatchObject([{ width: 4 }])
  })

  it('locates a problem by the comment before its statement, or in the synthesized text without one', () => {
    const body = [
      '  -- /p/src/alu.vhd:42:7', // 16
      '  y <= std_logic_vector (unsigned (a) * unsigned (a));', // 17: multiplication
      '  -- alu.vhd:50:3',
      '  process (clk)', // 19
      '  begin',
      '    if rising_edge (clk) then',
      '      q <= a;',
      '    end if;',
      '    q <= a;', // 24: outside the register template
      '  end process;',
      '  w <= a sll 1;' // 26: no comment of its own
    ].join('\n')
    const ports = '    clk : in std_logic;\n    a : in std_logic_vector (3 downto 0);\n    y : out std_logic_vector (3 downto 0);\n    q : out std_logic_vector (3 downto 0);\n    w : out std_logic_vector (3 downto 0)'
    const { project, problems } = translateSynthesized(synthesized(ports, '', body), 't')
    expect(project).toBeNull()
    expect(problems.map((p) => [p.path, p.line])).toEqual([['/p/src/alu.vhd', 42], ['alu.vhd', 50], [SYNTHESIZED_PATH, 26]])
    expect(problems[0].path.endsWith('alu.vhd')).toBe(true)
    expect(problems[0].message).toMatch(/multiplication/)
    expect(problems[2].message).toMatch(/shift/)
  })
})
