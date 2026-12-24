/**
 * "sim" tab of the side panel: the instance tree of the loaded simulation. It only chooses the
 * current instance and asks for signals to be added; the signals themselves are listed by the
 * Objects panel of the wave window.
 */
import { useMemo, useState } from 'react'
import type { VcdData, VcdSignal } from '@shared/waveform/vcd'
import { buildScopes, currentScope, scopeKey, visibleScopes } from '../waveform/scopes'

interface Props {
  data: VcdData
  /** scope key of the current instance ('' = the first one) */
  instance: string
  onSelect: (instance: string) => void
  onAdd: (signals: VcdSignal[]) => void
}

/** Draw the instance tree: click selects the current instance, the arrow opens or closes it, double-click adds its signals to the wave. */
export default function SimPanel({ data, instance, onSelect, onAdd }: Props) {
  const scopes = useMemo(() => buildScopes(data), [data])
  const parents = useMemo(() => new Set(scopes.filter((s) => s.path.length > 1).map((s) => scopeKey(s.path.slice(0, -1)))), [scopes])
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const current = currentScope(scopes, instance)

  const toggle = (key: string) =>
    setCollapsed((c) => {
      const next = new Set(c)
      if (!next.delete(key)) next.add(key)
      return next
    })

  return (
    <div className="sim-tree">
      {visibleScopes(scopes, collapsed).map((sc) => {
        const k = scopeKey(sc.path)
        return (
          <div
            key={k}
            className={'tree-item' + (current === sc ? ' sel' : '')}
            style={{ paddingLeft: 6 + (sc.path.length - 1) * 12 }}
            onClick={() => onSelect(k)}
            onDoubleClick={() => onAdd(sc.signals)}
            title="Double-click to add all signals of this instance"
          >
            {parents.has(k) ? (
              <span
                className="tree-arrow"
                onClick={(e) => {
                  e.stopPropagation()
                  toggle(k)
                }}
                // a double-click on the arrow is two toggles, not "add all signals"
                onDoubleClick={(e) => e.stopPropagation()}
              >
                {collapsed.has(k) ? '▸' : '▾'}
              </span>
            ) : (
              <span className="tree-arrow" />
            )}
            {sc.path[sc.path.length - 1]}
          </div>
        )
      })}
    </div>
  )
}
