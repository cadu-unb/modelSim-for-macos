/** Top toolbar: project, compile and simulation controls. */
import type { MenuAction, WindowInfo } from '@shared/contract'
import { formatAccelerator, MENU, type MenuEntry } from '@shared/menu'
import type { EntityInfo, Std } from '@shared/project'
import { formatTime } from '@shared/waveform/time'
import { CompileIcon, FileIcon, FileNewIcon, FolderOpenIcon, RestartIcon, RunAllIcon, RunIcon, SaveIcon, StopIcon, WaveIcon } from '../ui/icons'

interface Props {
  /** decides how shortcuts are written in the tooltips; null until the main process has described the window */
  platform: WindowInfo['platform'] | null
  hasProject: boolean
  canSave: boolean
  busy: boolean
  std: Std
  top: string
  entities: EntityInfo[]
  runLength: string
  simTime: number
  onOpenFolder: () => void
  onOpenFile: () => void
  onNewFile: () => void
  onSave: () => void
  /** compile what changed since the last compilation */
  onCompile: () => void
  /** compile every file from scratch */
  onCompileAll: () => void
  onStd: (s: Std) => void
  onTop: (name: string) => void
  /** open the Start Simulation dialog */
  onStartSimulation: () => void
  onRunLength: (v: string) => void
  onRun: () => void
  onRunAll: () => void
  onBreak: () => void
  onRestart: () => void
  onOpenVcd: () => void
}

/** Render the toolbar; a button's tooltip ends with the shortcut of its menu action, written the way the platform shows it. */
export default function Toolbar(p: Props) {
  /** `text` followed by the shortcut that MENU gives to `action`, e.g. `Save (Ctrl+S)`. */
  const tip = (text: string, action: MenuAction) => {
    const accel = MENU.flatMap((m) => m.items).find((it): it is MenuEntry => 'action' in it && it.action === action)?.accelerator
    return accel && p.platform ? `${text} (${formatAccelerator(accel, p.platform)})` : text
  }
  return (
    <header className="toolbar">
      <button onClick={p.onOpenFolder} title={tip('Open project folder', 'open-folder')}><FolderOpenIcon /> Open Folder</button>
      <button onClick={p.onOpenFile} title={tip('Add .vhd/.vhdl files to this project — files from other folders are copied in', 'open-file')}><FileIcon /> Open File</button>
      <button onClick={p.onNewFile} disabled={!p.hasProject} title={tip('New VHDL file', 'new-file')}><FileNewIcon /> New</button>
      <button onClick={p.onSave} disabled={!p.canSave} title={tip('Save', 'save')}><SaveIcon /> Save</button>
      <span className="sep" />
      <button onClick={p.onCompile} disabled={!p.hasProject || p.busy} title={tip('Compile the files changed since the last compilation', 'compile-out-of-date')}><CompileIcon /> Compile</button>
      <button onClick={p.onCompileAll} disabled={!p.hasProject || p.busy} title={tip('Compile all files from scratch', 'compile-all')}>Compile All</button>
      <select value={p.std} onChange={(e) => p.onStd(e.target.value as Std)} title="VHDL standard">
        <option value="08">VHDL-2008</option>
        <option value="93c">VHDL-93</option>
      </select>
      <span className="sep" />
      <label className="lbl">Top</label>
      <select value={p.top} onChange={(e) => p.onTop(e.target.value)} title="Top-level entity / testbench">
        {!p.entities.length && <option value="">—</option>}
        {p.entities.map((e) => (
          <option key={e.name} value={e.name}>
            {e.name}
            {e.top ? ' (top)' : ''}
          </option>
        ))}
      </select>
      <button onClick={p.onStartSimulation} disabled={!p.hasProject || p.busy} title={tip('Start Simulation: choose the design unit, its architecture and the default time unit', 'start-simulation')}>Simulate…</button>
      <input className="runlen" value={p.runLength} onChange={(e) => p.onRunLength(e.target.value)} title="Run length" onKeyDown={(e) => e.key === 'Enter' && p.onRun()} />
      <button onClick={p.onRun} disabled={!p.hasProject || p.busy} title={tip('Run', 'run')}><RunIcon /> Run</button>
      <button onClick={p.onRunAll} disabled={!p.hasProject || p.busy} title={tip('Run -All', 'run-all')}><RunAllIcon /> Run -All</button>
      <button onClick={p.onBreak} disabled={!p.busy} title={tip('Break', 'break')}><StopIcon /> Break</button>
      <button onClick={p.onRestart} disabled={!p.hasProject} title={tip('Restart', 'restart')}><RestartIcon /> Restart</button>
      <span className="sep" />
      <button onClick={p.onOpenVcd} title={tip('Open a .vcd waveform file', 'open-vcd')}><WaveIcon /> Open VCD</button>
      <span className="spacer" />
      <span className="now">Now: {formatTime(p.simTime)}</span>
    </header>
  )
}
