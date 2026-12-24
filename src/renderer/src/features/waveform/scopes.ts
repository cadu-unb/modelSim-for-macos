/** Instance tree of a waveform, for the sim tab of the side panel and the Objects panel. */
import type { VcdData, VcdSignal } from '@shared/waveform/vcd'

export interface Scope {
  path: string[]
  /** signals declared directly in this scope */
  signals: VcdSignal[]
}

export const scopeKey = (path: string[]) => path.join('/')

/** All scopes that (transitively) contain signals, sorted by path. */
export function buildScopes(data: VcdData): Scope[] {
  const m = new Map<string, Scope>()
  for (const s of data.signals) {
    for (let d = 1; d <= s.scope.length; d++) {
      const p = s.scope.slice(0, d)
      if (!m.has(scopeKey(p))) m.set(scopeKey(p), { path: p, signals: [] })
    }
    m.get(scopeKey(s.scope))?.signals.push(s)
  }
  return [...m.values()]
    .filter((sc) => data.signals.some((s) => scopeKey(s.scope).startsWith(scopeKey(sc.path))))
    .sort((a, b) => scopeKey(a.path).localeCompare(scopeKey(b.path)))
}

/**
 * Find the current instance: the scope whose key is `instance`, or the first one when no scope
 * has that key (nothing chosen yet, or the key belongs to a previous simulation).
 */
export function currentScope(scopes: Scope[], instance: string): Scope | undefined {
  return scopes.find((s) => scopeKey(s.path) === instance) ?? scopes[0]
}

/** Drop the scopes under a closed instance; `collapsed` holds the keys of the closed ones. */
export function visibleScopes(scopes: Scope[], collapsed: Set<string>): Scope[] {
  return scopes.filter((sc) => !sc.path.some((_, depth) => depth > 0 && collapsed.has(scopeKey(sc.path.slice(0, depth)))))
}
