import { describe, it, expect } from 'vitest'
import type { EntityInfo } from '@shared/project'
import { parseForce, type ForceCmd } from '@shared/simulation/force'
import { forceError, suggestedForceValue, undrivenWarnings } from '../../src/renderer/src/features/simulation/checks'
import { parseSession, serializeSession, SESSION_VERSION } from '../../src/renderer/src/features/simulation/session'

const counter: EntityInfo = { name: 'counter', hasPorts: true, inputs: ['clk', 'rst'], top: false }
const f = (s: string) => parseForce(s, 0) as ForceCmd

describe('run checks', () => {
  it('warns about undriven inputs and suggests force or a testbench', () => {
    const w = undrivenWarnings(counter, [], ['counter_tb'])
    expect(w[0]).toContain('clk, rst')
    expect(w[1]).toContain('counter_tb')
    expect(undrivenWarnings(counter, [f('clk 0')], [])).toEqual(["** Warning: inputs not forced (stay 'U'): rst"])
    expect(undrivenWarnings(counter, [f('clk 0'), f('rst 1')], [])).toEqual([])
  })
  it('only allows forcing inputs of the top', () => {
    expect(forceError('clk', counter)).toBeNull()
    expect(forceError('q', counter)).toContain('not an input port')
  })
  it('suggests a clock, zeros or the current force', () => {
    expect(suggestedForceValue('clk', 1, [])).toBe('0 0, 1 50 ns -repeat 100 ns')
    expect(suggestedForceValue('d', 4, [])).toBe('0000')
    expect(suggestedForceValue('rst', 1, [f('rst 1')])).toBe('1')
  })
})

describe('session file', () => {
  it('round-trips and ignores wave lists from older versions', () => {
    const s = { waves: [{ kind: 'signal' as const, key: '/tb/a', radix: 'bin' as const }], forces: [f('clk 0')], cursors: [] }
    expect(parseSession(serializeSession(s))).toEqual(s)
    expect(parseSession(JSON.stringify({ waves: s.waves, forces: [] }))).toEqual({ waves: null, forces: [], cursors: null })
    expect(parseSession(JSON.stringify({ v: 1, waves: s.waves, forces: [] }))).toEqual({ waves: null, forces: [], cursors: null })
    expect(parseSession('not json')).toEqual({ waves: null, forces: null, cursors: null })
  })
  it('converts the wave list of version 2 and accepts dividers in version 3', () => {
    const v2 = { v: 2, waves: [{ key: '/tb/a', radix: 'hex' }, { key: '/tb/b', radix: 'bin', expanded: true }], forces: [] }
    expect(parseSession(JSON.stringify(v2)).waves).toEqual([
      { kind: 'signal', key: '/tb/a', radix: 'hex' },
      { kind: 'signal', key: '/tb/b', radix: 'bin', expanded: true }
    ])
    expect(SESSION_VERSION).toBe(3)
    const waves = [
      { kind: 'divider' as const, id: 'd1', label: 'Clock' },
      { kind: 'signal' as const, key: '/tb/clk', radix: 'bin' as const }
    ]
    expect(parseSession(JSON.stringify({ v: 3, waves, forces: [] })).waves).toEqual(waves)
    expect(parseSession(serializeSession({ waves, forces: [], cursors: [] })).waves).toEqual(waves)
  })
  it('round-trips the color and the height of a signal and accepts signals without them', () => {
    const waves = [
      { kind: 'signal' as const, key: '/tb/clk', radix: 'bin' as const, color: 'cyan' as const, height: 'tall' as const },
      { kind: 'signal' as const, key: '/tb/count', radix: 'ascii' as const },
      { kind: 'group' as const, id: 'g1', name: 'Control', collapsed: false, items: [{ kind: 'signal' as const, key: '/tb/rst', radix: 'oct' as const, color: 'red' as const }] }
    ]
    const text = serializeSession({ waves, forces: [], cursors: [] })
    expect(parseSession(text).waves).toEqual(waves)
    expect(JSON.parse(text).waves[0]).toEqual(waves[0])
    expect(SESSION_VERSION).toBe(3)
    // a file written before the two fields existed
    const before = [{ kind: 'signal', key: '/tb/clk', radix: 'bin' }]
    const read = parseSession(JSON.stringify({ v: 3, waves: before, forces: [] })).waves
    expect(read).toEqual(before)
    expect(read![0]).not.toHaveProperty('color')
    expect(read![0]).not.toHaveProperty('height')
  })
  it('round-trips a wave list with a group, still in version 3', () => {
    const s = {
      waves: [
        { kind: 'signal' as const, key: '/tb/q', radix: 'hex' as const },
        {
          kind: 'group' as const,
          id: 'g1',
          name: 'Control',
          collapsed: true,
          items: [
            { kind: 'signal' as const, key: '/tb/clk', radix: 'bin' as const },
            { kind: 'divider' as const, id: 'd1', label: 'Reset' },
            { kind: 'signal' as const, key: '/tb/rst', radix: 'bin' as const, expanded: true }
          ]
        }
      ],
      forces: [f('clk 0')],
      cursors: []
    }
    const text = serializeSession(s)
    expect(JSON.parse(text).v).toBe(3)
    expect(parseSession(text)).toEqual(s)
  })
  it('round-trips two cursors, one of them locked, and accepts a session without cursors', () => {
    const s = {
      waves: [{ kind: 'signal' as const, key: '/tb/a', radix: 'bin' as const }],
      forces: [],
      cursors: [
        { id: 'c1', name: 'Cursor 1', t: 40, locked: false },
        { id: 'c3', name: 'Reset end', t: 15, locked: true }
      ]
    }
    const text = serializeSession(s)
    expect(JSON.parse(text).v).toBe(3)
    expect(parseSession(text)).toEqual(s)
    // a file written before cursors existed: the rest is read as before
    expect(parseSession(JSON.stringify({ v: 3, waves: s.waves, forces: [] }))).toEqual({ waves: s.waves, forces: [], cursors: null })
    // malformed entries and repeated ids are left out
    const mixed = [s.cursors[0], { id: 'c2', name: 'no time', locked: false }, { ...s.cursors[1], id: 'c1' }, 7, null]
    expect(parseSession(JSON.stringify({ v: 3, waves: [], forces: [], cursors: mixed })).cursors).toEqual([s.cursors[0]])
  })
  it('round-trips the architecture and the default time unit, and ignores invalid ones', () => {
    const s = { waves: [], forces: [], cursors: [], arch: 'rtl', timeUnit: 'us' as const }
    expect(parseSession(serializeSession(s))).toEqual(s)
    // a session written before these fields existed has neither
    const old = parseSession(JSON.stringify({ v: 3, waves: [], forces: [], cursors: [] }))
    expect('arch' in old || 'timeUnit' in old).toBe(false)
    const bad = parseSession(JSON.stringify({ v: 3, waves: [], forces: [], cursors: [], arch: 7, timeUnit: 'xyz' }))
    expect('arch' in bad || 'timeUnit' in bad).toBe(false)
  })
})
