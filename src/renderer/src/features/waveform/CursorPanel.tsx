/**
 * Strip under the wave area with one line per cursor, in time order: name, time, lock and
 * remove, plus the distance between neighbours. It reads and changes the cursors of the
 * `waveView` store by itself, so it renders without the rest of the wave window.
 */
import { useState, useSyncExternalStore } from 'react'
import { CloseIcon, PlusIcon } from '../../ui/icons'
import { addCursor, byTime, deltas, nearestCursor, removeCursor, renameCursor, toggleLock } from './cursors'
import type { WaveView } from './waveView'

interface Props {
  waveView: WaveView
  /** text of a time given in VCD units */
  fmt: (t: number) => string
  timescaleFs: number
  /** time at the middle of the visible window, where `+` puts a new cursor */
  centerTime: () => number
}

/** Padlock, closed or open. */
function LockIcon({ locked }: { locked: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d={locked ? 'M4.5 7.5h7v6h-7z M6 7.5v-2a2 2 0 0 1 4 0v2' : 'M4.5 7.5h7v6h-7z M6 7.5v-2a2 2 0 0 1 4 0'} />
    </svg>
  )
}

/** Frequency whose period is `dt` VCD units, as text. */
function frequencyOf(dt: number, timescaleFs: number): string {
  return `${+(1e15 / (dt * timescaleFs) / 1e6).toPrecision(4)} MHz`
}

export default function CursorPanel({ waveView, fmt, timescaleFs, centerTime }: Props) {
  const cursors = useSyncExternalStore(waveView.subscribe, () => waveView.get().cursors)
  const activeId = useSyncExternalStore(waveView.subscribe, () => waveView.get().activeCursor)
  /** cursor being renamed and the text typed so far */
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)

  const sorted = byTime(cursors)
  const gaps = deltas(cursors)

  const add = () => {
    const next = addCursor(waveView.get().cursors, centerTime())
    waveView.set({ cursors: next, activeCursor: next[next.length - 1].id })
  }
  const remove = (id: string) => {
    const { cursors: list, activeCursor } = waveView.get()
    // removing the active cursor hands the role to its nearest neighbour
    waveView.set({ cursors: removeCursor(list, id), activeCursor: activeCursor === id ? (nearestCursor(list, id)?.id ?? null) : activeCursor })
  }
  const commitRename = () => {
    if (!editing) return
    const name = editing.name.trim()
    if (name) waveView.set({ cursors: renameCursor(waveView.get().cursors, editing.id, name) })
    setEditing(null)
  }

  return (
    <div className="wave-cursors">
      <div className="cursor-head">
        <span>Cursors</span>
        <button className="cursor-add" title="New cursor at the middle of the window" onClick={add}>
          <PlusIcon />
        </button>
      </div>
      <div className="cursor-rows">
        {sorted.map((c, i) => (
          <div key={c.id}>
            {i > 0 && (
              <div className="cursor-delta">
                Δ {fmt(gaps[i - 1].dt)}
                {gaps[i - 1].dt > 0 && <span className="dim"> ({frequencyOf(gaps[i - 1].dt, timescaleFs)})</span>}
              </div>
            )}
            <div className={'cursor-row' + (c.id === activeId ? ' active' : '') + (c.locked ? ' locked' : '')} onClick={() => waveView.set({ activeCursor: c.id })}>
              {editing?.id === c.id ? (
                <input
                  className="name"
                  autoFocus
                  value={editing.name}
                  onChange={(e) => setEditing({ id: c.id, name: e.target.value })}
                  onFocus={(e) => e.target.select()}
                  onBlur={commitRename}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename()
                    else if (e.key === 'Escape') setEditing(null)
                  }}
                />
              ) : (
                <span className="name" title="Double-click to rename" onDoubleClick={() => setEditing({ id: c.id, name: c.name })}>
                  {c.name}
                </span>
              )}
              <span className="time">{fmt(c.t)}</span>
              <button
                className={'lock' + (c.locked ? ' on' : '')}
                title={c.locked ? 'Unlock cursor' : 'Lock cursor in place'}
                onClick={(e) => {
                  e.stopPropagation()
                  waveView.set({ cursors: toggleLock(waveView.get().cursors, c.id) })
                }}
              >
                <LockIcon locked={c.locked} />
              </button>
              <button
                className="remove"
                title="Remove cursor"
                onClick={(e) => {
                  e.stopPropagation()
                  remove(c.id)
                }}
              >
                <CloseIcon />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
