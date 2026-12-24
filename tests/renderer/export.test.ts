import { describe, it, expect } from 'vitest'
import { classifyFiles } from '../../src/shared/vhdl/classify'
import { defaultExportEntity, exportableEntities } from '../../src/renderer/src/features/export/entities'
import { DEFAULT_EXPORT_MODE, EXPORT_MODE_STORAGE_KEY, EXPORT_MODES, exportMode, isExportModeId, loadExportMode, saveExportMode } from '../../src/renderer/src/features/export/modes'
import { failureLines, fileMark, successLines } from '../../src/renderer/src/features/export/messages'
import { parseCommand } from '../../src/renderer/src/features/transcript/commands'

const COUNTER = `
entity counter is
  port (clk : in std_logic; q : out std_logic);
end entity;
architecture rtl of counter is begin q <= clk; end architecture;`

const HALF_ADDER = `
entity half_adder is
  port (a, b : in std_logic; s, c : out std_logic);
end entity;
architecture rtl of half_adder is begin s <= a xor b; c <= a and b; end architecture;`

const COUNTER_TB = `
entity counter_tb is
end entity;
architecture sim of counter_tb is
  signal clk, q : std_logic;
begin
  dut : entity work.counter port map (clk => clk, q => q);
end architecture;`

const project = (texts: Record<string, string>) => {
  const sources = Object.entries(texts).map(([rel, text]) => ({ path: `/p/${rel}`, rel, text }))
  return { files: classifyFiles(sources), sources }
}

describe('exportableEntities', () => {
  it('lists only the entities that have ports', () => {
    const { files } = project({ 'half_adder.vhd': HALF_ADDER, 'counter.vhd': COUNTER, 'counter_tb.vhd': COUNTER_TB })
    expect(exportableEntities(files)).toEqual(['half_adder', 'counter'])
  })
})

describe('defaultExportEntity', () => {
  const { files, sources } = project({ 'half_adder.vhd': HALF_ADDER, 'counter.vhd': COUNTER, 'counter_tb.vhd': COUNTER_TB })

  it('gives the entity a testbench top instantiates', () => {
    expect(defaultExportEntity(files, 'counter_tb', sources)).toBe('counter')
  })

  it('gives the top itself when it has ports', () => {
    expect(defaultExportEntity(files, 'counter', sources)).toBe('counter')
    expect(defaultExportEntity(files, 'half_adder', sources)).toBe('half_adder')
  })

  it('falls back to the first entity with ports', () => {
    expect(defaultExportEntity(files, 'counter_tb', [])).toBe('half_adder')
    expect(defaultExportEntity(files, '', sources)).toBe('half_adder')
  })

  it('gives null when no entity has ports', () => {
    const only = project({ 'counter_tb.vhd': COUNTER_TB })
    expect(defaultExportEntity(only.files, 'counter_tb', only.sources)).toBeNull()
  })
})

describe('export modes', () => {
  it('registers exactly the faithful and the synthesized modes, each with its texts', () => {
    expect(EXPORT_MODES.map((m) => m.id)).toEqual(['faithful', 'synth'])
    for (const m of EXPORT_MODES) for (const text of [m.label, m.description, m.result, m.accepts]) expect(text).not.toBe('')
    expect(exportMode('synth')).toMatchObject({ label: 'Synthesized', needsGhdl: true })
    expect(exportMode('synth').description).toBe('Accepts any synthesizable VHDL (case, generate, processes). GHDL rewrites the design, so internal signals get generated names.')
    expect(DEFAULT_EXPORT_MODE).toBe('faithful')
  })

  it('registers the faithful mode with a label and a description', () => {
    expect(exportMode('faithful')).toMatchObject({ label: 'Faithful' })
    expect(exportMode('faithful').description).toMatch(/^Mirrors your code/)
    expect(isExportModeId('faithful')).toBe(true)
    expect(isExportModeId('xyz')).toBe(false)
  })

  const HALF_ADDER_FILE = `library ieee;\nuse ieee.std_logic_1164.all;\n${HALF_ADDER}`
  const job = (synthesized: string | null) => ({
    entity: 'half_adder',
    sources: async () => [{ path: '/p/half_adder.vhd', text: HALF_ADDER_FILE }],
    synthesize: async () => synthesized
  })

  it('translates the project files in the faithful mode', async () => {
    const translation = await exportMode('faithful').translate(job(null))
    expect(translation?.problems).toEqual([])
    expect(translation?.project?.main).toBe('half_adder')
  })

  it('translates what GHDL synthesized in the synthesized mode', async () => {
    const translation = await exportMode('synth').translate(job(HALF_ADDER_FILE))
    expect(translation?.problems).toEqual([])
    expect(translation?.project?.main).toBe('half_adder')
  })

  it('gives null in the synthesized mode when GHDL fails', async () => {
    expect(await exportMode('synth').translate(job(null))).toBeNull()
  })

  it('remembers the last mode used', () => {
    const data = new Map<string, string>()
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
    expect(loadExportMode(storage)).toBe(DEFAULT_EXPORT_MODE)
    saveExportMode('faithful', storage)
    expect(data.get(EXPORT_MODE_STORAGE_KEY)).toBe('faithful')
    expect(loadExportMode(storage)).toBe('faithful')
    saveExportMode('synth', storage)
    expect(loadExportMode(storage)).toBe('synth')
    data.set(EXPORT_MODE_STORAGE_KEY, 'gone')
    expect(loadExportMode(storage)).toBe(DEFAULT_EXPORT_MODE)
  })
})

describe('export messages', () => {
  const problems = [{ path: '/p/bad.vhd', line: 10, message: 'process is not supported' }]

  it('ends a faithful failure suggesting the synthesized mode', () => {
    const lines = failureLines(exportMode('faithful'), 'bad', problems)
    expect(lines).toEqual([
      { kind: 'err', text: '/p/bad.vhd:10:1: process is not supported' },
      { kind: 'err', text: 'Export to vibesim (Faithful) failed: 1 unsupported construct(s). Try the Synthesized mode (export vsim -synth).' }
    ])
    expect(lines.at(-1)?.text.endsWith('Try the Synthesized mode (export vsim -synth).')).toBe(true)
  })

  it('does not suggest the synthesized mode to itself', () => {
    expect(failureLines(exportMode('synth'), 'bad', problems).at(-1)?.text).toBe('Export to vibesim (Synthesized) failed: 1 unsupported construct(s).')
  })

  it('tells when GHDL could not synthesize', () => {
    expect(failureLines(exportMode('synth'), 'counter', null)).toEqual([{ kind: 'err', text: 'Export to vibesim (Synthesized) failed: GHDL could not synthesize counter.' }])
  })

  it('reports a written file, with the note of the synthesized mode', () => {
    const vsim = { main: 'counter', circuits: [{ components: [{}, {}] }] } as never
    expect(successLines(exportMode('faithful'), 'counter', '/p/out.vsim', vsim).map((l) => l.text)).toEqual(['Exported counter to /p/out.vsim (Faithful mode)', '1 circuit(s), 2 component(s).'])
    expect(successLines(exportMode('synth'), 'counter', '/p/out.vsim', vsim).map((l) => l.text)).toEqual([
      'Exported counter to /p/out.vsim (Synthesized mode)',
      '1 circuit(s), 2 component(s).',
      'Internal signal names were generated by GHDL.'
    ])
  })

  it('marks the file with the mode and the entity', () => {
    expect(fileMark(exportMode('synth'), 'counter')).toBe('# exported by VHDL Sim (Synthesized mode) from counter')
    expect(fileMark(exportMode('faithful'), 'counter')).toBe('# exported by VHDL Sim (Faithful mode) from counter')
  })
})

describe('parseCommand: export vsim', () => {
  it('parses the command without arguments', () => {
    expect(parseCommand('export vsim')).toEqual({ kind: 'export-vsim' })
  })

  it('parses the entity, in lower case', () => {
    expect(parseCommand('export vsim counter')).toEqual({ kind: 'export-vsim', entity: 'counter' })
    expect(parseCommand('export vsim Counter')).toEqual({ kind: 'export-vsim', entity: 'counter' })
  })

  it('parses the mode, the entity and the file', () => {
    expect(parseCommand('export vsim -faithful counter out/counter.vsim')).toEqual({ kind: 'export-vsim', mode: 'faithful', entity: 'counter', file: 'out/counter.vsim' })
    expect(parseCommand('export vsim -faithful')).toEqual({ kind: 'export-vsim', mode: 'faithful' })
    expect(parseCommand('export vsim -synth counter')).toEqual({ kind: 'export-vsim', mode: 'synth', entity: 'counter' })
  })

  it('refuses a mode that is not registered', () => {
    expect(parseCommand('export vsim -xyz')).toEqual({ error: 'export vsim: unknown mode -xyz (use -faithful, -synth).' })
  })

  it('refuses anything else', () => {
    expect(parseCommand('export')).toHaveProperty('error')
    expect(parseCommand('export wave')).toHaveProperty('error')
    expect(parseCommand('export vsim a b c')).toHaveProperty('error')
  })
})
