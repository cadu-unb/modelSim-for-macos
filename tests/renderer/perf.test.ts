import { afterEach, describe, expect, it, vi } from 'vitest'

/** Load services/perf.ts against a fake `window.api` whose windowInfo reports `perf`. */
async function loadPerf(perf: boolean) {
  vi.resetModules()
  vi.stubGlobal('window', { api: { windowInfo: async () => ({ platform: 'linux', customFrame: true, maximized: false, perf }) } })
  const mod = await import('../../src/renderer/src/services/perf')
  const lines: string[] = []
  await mod.startPerf((kind, text) => lines.push(`${kind}|${text}`))
  return { ...mod, lines }
}

describe('perf service', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('measures and logs when main reports perf on', async () => {
    const p = await loadPerf(true)
    expect(p.perfEnabled()).toBe(true)
    expect(p.time('sync', () => 7)).toBe(7)
    expect(await p.timeAsync('async', () => new Promise<string>((r) => setTimeout(() => r('ok'), 20)))).toBe('ok')
    expect(p.lastMs('sync')).toBeGreaterThanOrEqual(0)
    expect(p.lastMs('async')).toBeGreaterThanOrEqual(15)
    p.mark('m')
    expect(p.sinceMark('m')).not.toBeNull()
    expect(p.sinceMark('m')).toBeNull()
    p.perfLog(`x ${p.formatMs(1.26)} ms`)
    expect(p.lines).toEqual(['info|perf: x 1.3 ms'])
  })

  it('does nothing when perf is off', async () => {
    const p = await loadPerf(false)
    expect(p.perfEnabled()).toBe(false)
    expect(p.time('sync', () => 7)).toBe(7)
    expect(await p.timeAsync('async', async () => 'ok')).toBe('ok')
    expect(p.lastMs('sync')).toBe(0)
    expect(p.lastMs('async')).toBe(0)
    p.mark('m')
    expect(p.sinceMark('m')).toBeNull()
    p.perfLog('x')
    expect(p.lines).toEqual([])
  })

  it('keeps the duration when the measured function throws', async () => {
    const p = await loadPerf(true)
    expect(() =>
      p.time('boom', () => {
        throw new Error('boom')
      })
    ).toThrow('boom')
    expect(p.lastMs('boom')).toBeGreaterThanOrEqual(0)
  })
})
