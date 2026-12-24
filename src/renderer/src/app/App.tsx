/**
 * Root component. It composes the feature hooks, connects them where one feature needs another
 * (e.g. compiling saves the editors), executes Transcript commands and lays out the window: the
 * fixed center (editor and wave tabs) and, around it, the movable panels placed by the arrangement
 * of `ui/layout.ts`.
 * Feature logic lives in features/*; this file should only wire and render.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { GhdlStatus, MenuAction, WindowInfo } from '@shared/contract'
import { entryForKey, entryToRun, type MenuEntry } from '@shared/menu'
import type { ProjectFile } from '@shared/project'
import { defaultRadix, formatValue } from '@shared/waveform/radix'
import { formatTime } from '@shared/waveform/time'
import { valueAt, type VcdSignal } from '@shared/waveform/vcd'
import { api, errorMessage } from '../services/api'
import EditorPane from '../features/editor/EditorPane'
import { defaultExportEntity } from '../features/export/entities'
import ExportDialog from '../features/export/ExportDialog'
import { loadExportMode, type ExportModeId } from '../features/export/modes'
import { readSources, useVsimExport } from '../features/export/useVsimExport'
import { useEditorTabs, WAVE_TAB } from '../features/editor/useEditorTabs'
import LibraryPanel from '../features/project/LibraryPanel'
import ProjectPanel from '../features/project/ProjectPanel'
import SimPanel from '../features/project/SimPanel'
import { useProject } from '../features/project/useProject'
import { suggestedForceValue } from '../features/simulation/checks'
import type { SimOptions } from '../features/simulation/session'
import StartSimulationDialog from '../features/simulation/StartSimulationDialog'
import { useSession } from '../features/simulation/useSession'
import { useSimulation } from '../features/simulation/useSimulation'
import { parseCommand, type Command } from '../features/transcript/commands'
import { MAX_DO_DEPTH, splitDoScript, type DoCommand } from '../features/transcript/doScript'
import { HELP } from '../features/transcript/help'
import Transcript from '../features/transcript/Transcript'
import { useTranscript } from '../features/transcript/useTranscript'
import type { ImageBackground } from '../features/waveform/exportImage'
import ObjectsPanel from '../features/waveform/ObjectsPanel'
import Waveform, { type WaveControl, type WaveImageSource } from '../features/waveform/Waveform'
import { useInstancePorts } from '../features/waveform/useInstancePorts'
import { fromWaveDo, matchKeyCase, toWaveDo } from '../features/waveform/waveFormat'
import { createWaveView } from '../features/waveform/waveView'
import { addDividerToGroup, addSignals, addToGroup, groupItems, insertDivider, matchSignals, renameDivider, renameGroup, setRadixAll, signalKey } from '../features/waveform/waveItems'
import { CloseIcon, WaveIcon } from '../ui/icons'
import DropZones, { usePanelDrag } from '../ui/DropZones'
import { movePanel, PANELS, panelsIn, REGIONS, reorderPanel, resetLayout, togglePanel, type Layout, type PanelId } from '../ui/layout'
import Panel from '../ui/Panel'
import type { ThemeChoice } from '../ui/theme'
import { setThemeChoice, useThemeChoice } from '../ui/useTheme'
import ExportImageDialog from './ExportImageDialog'
import PromptDialog, { type Prompt } from './PromptDialog'
import RegionView from './RegionView'
import StatusBar from './StatusBar'
import TitleBar from './TitleBar'
import Toolbar from './Toolbar'
import { useLayout } from './useLayout'
import { useSplitters } from './useSplitters'

const fileName = (p: string) => p.split('/').pop()!

/** Tabs of the side panel, as in ModelSim. */
type SideTab = 'project' | 'library' | 'sim'
/**
 * How a Transcript command failed. `error` is the message; `reported` says the details are already
 * in the Transcript (a compilation lists its own errors), so the message is only shown where it
 * adds something: with the file and line of a script.
 */
interface Failure {
  error: string
  reported?: true
}

/** Where a command that comes from a script was read. */
interface ScriptOrigin {
  /** the script file, as named in the `do` command */
  file: string
  line: number
  /** how many scripts are running inside one another, this one included */
  depth: number
}

const SIDE_TABS: { id: SideTab; label: string }[] = [
  { id: 'project', label: 'Project' },
  { id: 'library', label: 'Library' },
  { id: 'sim', label: 'sim' }
]

/** Menu item (View menu) that shows or hides each movable panel. */
const PANEL_ACTION = { project: 'toggle-project', objects: 'toggle-objects', transcript: 'toggle-transcript' } as const satisfies Record<PanelId, MenuAction>

/** Menu item (View menu) that chooses each theme. */
const THEME_ACTION = { dark: 'theme-dark', light: 'theme-light', system: 'theme-system' } as const satisfies Record<ThemeChoice, MenuAction>

/** What can take the whole window below the toolbar: a movable panel or the center (editor and wave tabs). */
type Maximized = PanelId | 'center'

/** One detached element per movable panel: the panel is drawn into it, and the region it is in holds it. */
const createPanelHosts = (): Record<PanelId, HTMLElement> => {
  const host = () => Object.assign(document.createElement('div'), { className: 'panel-host' })
  return { project: host(), objects: host(), transcript: host() }
}

export default function App() {
  const { lines, log, clear } = useTranscript()
  const project = useProject()
  const editor = useEditorTabs(log)
  const session = useSession(project.dir, project.top, log)
  const sim = useSimulation({
    log,
    dir: project.dir,
    top: project.top,
    arch: session.arch,
    timeUnit: session.timeUnit,
    topEntity: project.topEntity,
    entities: project.entities,
    files: project.files,
    refreshFiles: () => project.refresh(),
    saveEditors: () => saveEditors(editor.unsaved()),
    hasUnsaved: editor.dirty.size > 0,
    openAt: (f, l, c) => void editor.openFile(f, l, c),
    showWave: () => editor.setActive(WAVE_TAB),
    session
  })
  const { layout, change } = useLayout()
  const themeChosen = useThemeChoice()
  /** the area that takes the whole window below the toolbar, if any; screen state, not saved */
  const [maximized, setMaximized] = useState<Maximized | null>(null)
  /** Replace the arrangement; the new one is shown, so a maximized area is restored. */
  const changeLayout = useCallback(
    (fn: (layout: Layout) => Layout) => {
      setMaximized(null)
      change(fn)
    },
    [change]
  )
  const { drag } = useSplitters(layout, changeLayout)
  const panelDrag = usePanelDrag(layout, (panel, region, position) =>
    changeLayout((l) => (position === null ? movePanel(l, panel, region) : reorderPanel(l, panel, region, position)))
  )
  // A panel is drawn into its own element, which the region of the panel holds: moving the panel
  // moves that element, so the panel keeps its state (the text being typed in the Transcript).
  const [panelHosts] = useState(createPanelHosts)
  useLayoutEffect(() => {
    for (const p of PANELS) panelHosts[p].classList.toggle('maximized', maximized === p)
  }, [maximized, panelHosts])
  const toggleMaximized = (area: Maximized) => setMaximized((m) => (m === area ? null : area))
  /** View → Maximize Active Panel: restore what is maximized; otherwise maximize the panel that has the keyboard focus, or the center. */
  const maximizeActive = () =>
    setMaximized((m) => {
      if (m) return null
      const panel = document.activeElement?.closest('.panel')
      return PANELS.find((p) => panel?.classList.contains(`panel-${p}`)) ?? 'center'
    })
  const dialogOpen = useRef(false)
  // Esc restores a maximized area, unless the key was for a dialog
  useEffect(() => {
    if (!maximized) return
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !ev.defaultPrevented && !dialogOpen.current) setMaximized(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [maximized])
  /** zoom, cursors and scroll of the wave window; here because the Objects panel reads the active cursor */
  const [waveView] = useState(createWaveView)
  const [prompt, setPrompt] = useState<Prompt | null>(null)
  const [exportingImage, setExportingImage] = useState(false)
  /** the Start Simulation dialog is open */
  const [startingSim, setStartingSim] = useState(false)
  /** the Export to vibesim dialog is open */
  const [exportingVsim, setExportingVsim] = useState(false)
  dialogOpen.current = !!prompt || exportingImage || startingSim || exportingVsim
  /** set by the wave window: renders what it shows as a PNG image */
  const waveImage = useRef<WaveImageSource | null>(null)
  /** set by the wave window: its zoom actions and the time of its active cursor */
  const waveControl = useRef<WaveControl | null>(null)
  const [ghdl, setGhdl] = useState<Pick<GhdlStatus, 'path' | 'version'>>({ path: null, version: null })
  const [windowInfo, setWindowInfo] = useState<WindowInfo | null>(null)
  const [sideTab, setSideTab] = useState<SideTab>('project')
  /** scope key of the current instance: chosen in the sim tab, read by the Objects panel; screen state, not saved */
  const [instance, setInstance] = useState('')
  const instancePorts = useInstancePorts(sim.vcd, instance, project.top, project.files.map((f) => f.path))
  /** the sim tab was already selected by itself for this project: later simulations leave the tabs alone */
  const simTabShown = useRef(false)

  // ---------- waiting for a render ----------
  // A script runs one command after the other, and each must see the state the previous one left
  // (the top `vsim` chose, the waveform `run` loaded). State only reaches the functions of this
  // component in the next render, so the script waits for it between commands.
  const [renderCount, setRenderCount] = useState(0)
  const renderWanted = useRef(0)
  const renderWaiters = useRef<{ at: number; resolve: () => void }[]>([])
  useEffect(() => {
    // a waiter is served by the render that carries its own request: an earlier one (a click handled
    // meanwhile) may not include the state changes made before the request
    const due = renderWaiters.current.filter((w) => w.at <= renderCount)
    if (!due.length) return
    renderWaiters.current = renderWaiters.current.filter((w) => w.at > renderCount)
    due.forEach((w) => w.resolve())
  })
  /** Promise that resolves once every state change made so far has been rendered. */
  const rendered = useCallback(
    () =>
      new Promise<void>((resolve) => {
        const at = ++renderWanted.current
        renderWaiters.current.push({ at, resolve })
        setRenderCount(at)
      }),
    []
  )

  useEffect(() => {
    if (!sim.vcd || simTabShown.current) return
    simTabShown.current = true
    setSideTab('sim')
  }, [sim.vcd])
  // the sim tab is disabled without a simulation: until one loads again, Project takes its place
  const shownSideTab: SideTab = sideTab === 'sim' && !sim.vcd ? 'project' : sideTab

  // ---------- project ----------
  const saveEditors = async (tabs = editor.unsaved()) => {
    const n = await editor.save(tabs)
    if (n) {
      sim.invalidate()
      await project.refresh()
    }
    return n
  }

  const openProject = useCallback(
    async (d: string, fileToOpen?: string) => {
      editor.reset()
      sim.reset()
      simTabShown.current = false
      setSideTab('project')
      const list = await project.open(d)
      log('info', `Project opened: ${d} (${list.length} VHDL file(s))`)
      const first = fileToOpen ?? (list.find((f) => f.kind === 'design') ?? list[0])?.path
      if (first) editor.openFile(first)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [log]
  )

  useEffect(() => {
    api.windowInfo().then(setWindowInfo)
  }, [])

  useEffect(() => {
    api.ghdlStatus().then((s) => {
      setGhdl(s)
      if (s.path) log('info', `${s.version ?? 'GHDL'} — ${s.path}`)
      else log('err', s.hint)
    })
    api.lastProject().then((p) => {
      if (p) openProject(p)
    })
  }, [log, openProject])

  const selectTop = (name: string) => {
    project.setTop(name)
    sim.resetRun()
  }

  /** Library tab: double-click on an entity, the same as choosing it in the Top selector. */
  const setTopFromLibrary = (name: string) => {
    if (name === project.top) return
    selectTop(name)
    log('info', `Top-level set to ${name}.`)
  }

  /** sim tab (double-click on an instance) and Objects panel: add signals to the wave and show it. */
  const addInstanceSignals = (signals: VcdSignal[]) => {
    session.setWaves((ws) => addSignals(ws, signals))
    editor.setActive(WAVE_TAB)
  }

  const openFolder = async () => {
    const d = await api.openFolderDialog()
    if (d) openProject(d)
  }

  const newProject = async () => {
    const r = await api.newProjectDialog()
    if (!r) return
    log('info', `New project created: ${r.dir}`)
    openProject(r.dir, r.files[0])
  }

  /** With a project open: add files to it (copied in). Without: the file's folder becomes the project. */
  const openFileOrAdd = async () => {
    if (project.dir) {
      try {
        const added = await api.addFilesToProject(project.dir)
        if (!added.length) return
        for (const p of added) log('info', `Added to project: ${fileName(p)}`)
        sim.invalidate()
        await project.refresh()
        editor.openFile(added[added.length - 1])
      } catch (e) {
        log('err', errorMessage(e))
      }
      return
    }
    const p = await api.openFileDialog()
    if (!p) return
    const folder = p.slice(0, p.lastIndexOf('/')) || '/'
    await api.setLastProject(folder)
    openProject(folder, p)
  }

  const newFile = () => {
    if (!project.dir) return openFolder()
    setPrompt({
      title: <>New VHDL file (e.g. <code>alu.vhd</code> or <code>alu_tb.vhd</code>)</>,
      value: '',
      ok: 'Create',
      onOk: async (name) => {
        if (!project.dir || !name.trim()) return
        try {
          const p = await api.createFile(project.dir, name.trim())
          await project.refresh()
          editor.openFile(p)
        } catch (e) {
          log('err', errorMessage(e))
        }
      }
    })
  }

  const saveActive = () => {
    if (editor.activeTab) saveEditors([editor.activeTab])
  }

  /** A file was renamed (`to`) or moved to the Trash (`to` = null). */
  const movePath = (from: string, to: string | null) => {
    editor.movePath(from, to)
    sim.forgetFile(from)
  }

  const fileMenu = async (f: ProjectFile) => {
    const tb = (f.entities.find((e) => e.top) ?? f.entities[0])?.name ?? null
    const action = await api.fileContextMenu(f.path, tb && tb !== project.top ? tb : null)
    const name = fileName(f.path)
    try {
      switch (action) {
        case 'open':
          editor.openFile(f.path)
          break
        case 'compile':
          await sim.compile('selected', f.path)
          break
        case 'set-top':
          if (tb) {
            selectTop(tb)
            log('info', `Top-level set to ${tb}.`)
          }
          break
        case 'rename':
          setPrompt({
            title: <>Rename <code>{name}</code></>,
            value: name,
            ok: 'Rename',
            onOk: async (v) => {
              try {
                const to = await api.renameFile(f.path, v)
                if (to !== f.path) {
                  movePath(f.path, to)
                  log('info', `Renamed ${name} → ${fileName(to)}`)
                  await project.refresh()
                }
              } catch (e) {
                log('err', errorMessage(e))
              }
            }
          })
          break
        case 'duplicate': {
          const p = await api.duplicateFile(f.path)
          log('info', `Duplicated ${name} → ${fileName(p)}`)
          await project.refresh()
          editor.openFile(p)
          break
        }
        case 'copy-path':
          log('info', `Copied path: ${f.path}`)
          break
        case 'trash':
          if (await api.trashFile(f.path)) {
            movePath(f.path, null)
            log('info', `Moved ${name} to the Trash.`)
            await project.refresh()
          }
          break
      }
    } catch (e) {
      log('err', errorMessage(e))
    }
  }

  /** Right-click → Force… on a wave signal (top-level inputs only). */
  const forceDialog = (key: string, width: number) => {
    const name = key.split('/').pop()!.toLowerCase()
    const ent = project.topEntity
    if (key.split('/').length !== 3 || !ent?.inputs.includes(name)) {
      log('err', `** Error: only input ports of ${project.top} can be forced (${ent?.inputs.join(', ') || 'none'}).`)
      return
    }
    setPrompt({
      title: (
        <>
          Force <code>{name}</code>
          {sim.simTime ? <> from {formatTime(sim.simTime)}</> : null}: value [time][, value time]… [-repeat period]
          <div className="dim">
            ex.: <code>1</code> · <code>0 0, 1 50 ns -repeat 100 ns</code> · <code>0101</code> · <code>16#9</code>
          </div>
        </>
      ),
      value: suggestedForceValue(name, width, session.forces),
      ok: 'Force',
      onOk: (v) => v.trim() && runCommand(`force ${name} ${v.trim()}`)
    })
  }

  /** Right-click → Insert Divider… on a wave signal: the divider goes before item `wi`. */
  const insertDividerDialog = (wi: number) =>
    setPrompt({
      title: 'Insert divider: label',
      value: '',
      ok: 'Insert',
      onOk: (label) => session.setWaves((ws) => insertDivider(ws, label.trim(), wi))
    })

  /** Right-click → Rename… on a wave divider. */
  const renameDividerDialog = (id: string, label: string) =>
    setPrompt({
      title: 'Rename divider',
      value: label,
      ok: 'Rename',
      onOk: (v) => session.setWaves((ws) => renameDivider(ws, id, v.trim()))
    })

  /** Right-click → Group… on several selected wave rows: `wis` are the indexes of the selected items. */
  const groupDialog = (wis: number[]) =>
    setPrompt({
      title: 'Group: name',
      value: '',
      ok: 'Group',
      onOk: (name) => session.setWaves((ws) => groupItems(ws, wis, name.trim() || 'Group'))
    })

  /** Right-click → Rename… on the header of a wave group. */
  const renameGroupDialog = (id: string, name: string) =>
    setPrompt({
      title: 'Rename group',
      value: name,
      ok: 'Rename',
      onOk: (v) => v.trim() && session.setWaves((ws) => renameGroup(ws, id, v.trim()))
    })

  // ---------- wave format file (wave.do) ----------
  /** Replace the wave list by the one a format file describes; what the reading skipped goes to the Transcript. */
  const applyWaveFormat = (path: string, text: string) => {
    const { items, avisos } = fromWaveDo(text)
    for (const a of avisos) log('warn', `${fileName(path)}: ${a}`)
    const keys = sim.vcd?.signals.map(signalKey)
    const list = keys ? matchKeyCase(items, keys) : items
    session.setWaves(list)
    const signals = list.flatMap((w) => (w.kind === 'group' ? w.items : [w])).filter((w) => w.kind === 'signal')
    log('info', `Wave format loaded: ${path} (${signals.length} signal(s)).`)
    if (keys) {
      const known = new Set(keys)
      const missing = signals.filter((w) => !known.has(w.key)).length
      if (missing) log('warn', `${missing} signal(s) of ${fileName(path)} are not in the current simulation.`)
    }
    editor.setActive(WAVE_TAB)
  }

  /** File → Save Wave Format…: the dialog suggests `wave.do` in the project folder. */
  const saveWaveFormat = async () => {
    try {
      const path = await api.saveTextDialog(project.dir ? `${project.dir}/wave.do` : 'wave.do', toWaveDo(session.waves))
      if (path) log('info', `Wave format saved: ${path}`)
    } catch (e) {
      log('err', errorMessage(e))
    }
  }

  /** File → Load Wave Format… */
  const loadWaveFormat = async () => {
    try {
      const file = await api.openTextDialog(['do'])
      if (file) applyWaveFormat(file.path, file.content)
    } catch (e) {
      log('err', errorMessage(e))
    }
  }

  // ---------- wave image (PNG) ----------
  /** File → Export Wave Image… and the Image button of the wave window: ask for the background. */
  const exportImageDialog = () => {
    if (!sim.vcd) return log('err', 'No waveform to export — run first.')
    // a hidden wave window has no size to export, so it is shown before the image is composed
    editor.setActive(WAVE_TAB)
    setExportingImage(true)
  }

  /** Compose the image and save it where the user chooses; the dialog suggests `<top>-wave.png` in the project folder. */
  const exportImage = async (background: ImageBackground) => {
    try {
      const png = waveImage.current?.(background)
      if (!png) return log('err', 'No waveform to export — run first.')
      const name = `${project.top ? `${project.top}-` : ''}wave.png`
      const path = await api.savePngDialog(project.dir ? `${project.dir}/${name}` : name, png)
      if (path) log('info', `Wave image saved: ${path}`)
    } catch (e) {
      log('err', errorMessage(e))
    }
  }

  // ---------- export to vibesim (.vsim) ----------
  const runVsimExport = useVsimExport(log)

  /**
   * `export vsim`: save the open editors (the translation reads the files from disk) and export.
   * What the command leaves out is filled in: the last mode used and the default entity for the
   * current top. A mode that synthesizes first compiles what changed, as a run does.
   */
  const exportVsim = async (c: { mode?: ExportModeId; entity?: string; file?: string }): Promise<Failure | void> => {
    if (!project.dir) return { error: 'No project open.' }
    const saved = await saveEditors()
    const files = await project.refresh()
    const entity = c.entity ?? defaultExportEntity(files, project.top, await readSources(files))
    if (!entity) return { error: 'export vsim: no entity with ports in this project.' }
    const outcome = await runVsimExport({
      dir: project.dir,
      files,
      entity,
      mode: c.mode ?? loadExportMode(),
      file: c.file,
      std: sim.std,
      // `sim.needsCompile` here predates the save above, so what it saved counts as a change too
      compile: async () => (saved || sim.needsCompile ? sim.compile('out-of-date') : true)
    })
    if (outcome === 'failed') return { error: 'export to vibesim failed.', reported: true }
  }

  /**
   * Run `work` on the absolute path of a file named in a Transcript command; a relative name is
   * under the project folder. Gives the failure when the file cannot be named or `work` throws.
   */
  const withFile = async (name: string, work: (path: string) => Promise<void>): Promise<Failure | void> => {
    const absolute = /^(\/|[A-Za-z]:[\\/])/.test(name)
    if (!absolute && !project.dir) return { error: `No project open: give the full path of ${name}.` }
    try {
      await work(absolute ? name : `${project.dir}/${name}`)
    } catch (e) {
      return { error: errorMessage(e) }
    }
  }

  // ---------- Transcript commands ----------
  /**
   * Execute a parsed command; the promise resolves when the command is over (a compilation or a
   * run included), with the failure when there was one. `depth` is how many scripts are running
   * around it (0 = typed in the Transcript).
   */
  const execute = async (c: Command, depth: number): Promise<Failure | void> => {
    switch (c.kind) {
      case 'help':
        return HELP.forEach((h) => log('info', h))
      case 'clear':
        return clear()
      case 'compile': {
        // `vcom <file>` names the file relative to the project folder, as the Project panel shows it
        const ok = await (c.mode === 'selected' ? sim.compile('selected', project.files.find((f) => f.rel === c.file)?.path ?? c.file) : sim.compile(c.mode))
        return ok ? undefined : { error: 'compilation failed.', reported: true }
      }
      case 'vsim': {
        if (!project.entities.some((e) => e.name === c.entity)) log('warn', `Entity "${c.entity}" not found in project files (using it anyway).`)
        const changed = c.entity !== project.top
        // only what the command names is changed: the rest stays as the session of that top has it
        const options: SimOptions = { ...(c.arch && { arch: c.arch }), ...(c.timeUnit && { timeUnit: c.timeUnit }) }
        session.setSimOptions(c.entity, options)
        selectTop(c.entity)
        log('info', `Top-level set to ${c.entity}${c.arch ? `(${c.arch})` : ''}.${c.timeUnit ? ` Default time unit: ${c.timeUnit}.` : ''} Use "run" to simulate.`)
        if (changed) {
          // the session of the new top (wave list, forces) is read after the render that sets the top
          await rendered()
          await session.whenLoaded()
        }
        return
      }
      case 'run':
        return c.mode === 'all' ? sim.run('all') : sim.run('step', c.lengthFs)
      case 'restart':
        return sim.restart()
      case 'quit-sim':
        return sim.quitSim()
      case 'break':
        return sim.breakRun()
      case 'delete-wave':
        return session.setWaves([])
      case 'add-wave': {
        if (!sim.vcd) return { error: 'No simulation data yet — run first.' }
        const found = matchSignals(c.pattern, project.top, sim.vcd.signals)
        if (!found.length) return log('warn', `No signals match ${c.pattern}.`)
        session.setWaves((ws) => addSignals(ws, found, { radix: c.radix, color: c.color, height: c.height }))
        return editor.setActive(WAVE_TAB)
      }
      case 'add-divider': {
        const { label, group } = c
        session.setWaves((ws) => (group === undefined ? insertDivider(ws, label) : addDividerToGroup(ws, group, label)))
        return editor.setActive(WAVE_TAB)
      }
      case 'add-group': {
        if (!sim.vcd) return { error: 'No simulation data yet — run first.' }
        const signals = sim.vcd.signals
        const found = c.patterns.flatMap((p) => matchSignals(p, project.top, signals))
        if (!found.length) return log('warn', `No signals match ${c.patterns.join(' ')}.`)
        session.setWaves((ws) => addSignals(addToGroup(ws, c.name, found), found, { radix: c.radix, color: c.color, height: c.height }))
        return editor.setActive(WAVE_TAB)
      }
      case 'radix':
        return session.setWaves((ws) => setRadixAll(ws, c.radix))
      case 'examine': {
        const data = sim.vcd
        if (!data) return { error: 'No simulation loaded — run first.' }
        const fs = c.timeFs ?? waveControl.current?.cursorTimeFs() ?? data.endTime * data.timescaleFs
        // a time after the end of the run reads the last values
        const t = Math.min(fs / data.timescaleFs, data.endTime)
        const missing: string[] = []
        for (const name of c.signals) {
          const found = matchSignals(name, project.top, data.signals)
          if (!found.length) missing.push(name)
          for (const sig of found) {
            const v = valueAt(sig, t)
            const text = v === undefined ? '(no value)' : sig.width === 1 || sig.kind === 'real' ? v.toUpperCase() : formatValue(v, c.radix ?? defaultRadix(sig.width))
            log('info', `${signalKey(sig)} = ${text} @ ${formatTime(t * data.timescaleFs)}`)
          }
        }
        return missing.length ? { error: `examine: no signal matches ${missing.join(', ')}.` } : undefined
      }
      case 'wave-zoom': {
        if (!sim.vcd) return { error: 'No waveform loaded — run first.' }
        // the wave window measures itself after it is shown (and after a run gave it data): the
        // zoom needs that width, which arrives two frames and one render later
        editor.setActive(WAVE_TAB)
        await rendered()
        await new Promise<void>((f) => requestAnimationFrame(() => requestAnimationFrame(() => f())))
        await rendered()
        const wave = waveControl.current
        if (!wave) return { error: 'No waveform loaded — run first.' }
        if (c.mode === 'range') return wave.zoomRange(c.fromFs, c.toFs)
        return c.mode === 'full' ? wave.zoomFull() : c.mode === 'in' ? wave.zoomIn() : wave.zoomOut()
      }
      case 'echo':
        return log('info', c.text)
      case 'list-forces':
        return sim.listForces()
      case 'force':
        return sim.force(c.args)
      case 'noforce':
        return sim.noforce(c.names)
      case 'std':
        return sim.setStd(c.std)
      case 'theme':
        return setThemeChoice(c.theme)
      case 'export-vsim':
        return exportVsim(c)
      case 'write-format':
        return withFile(c.path, async (path) => {
          await api.writeFile(path, toWaveDo(session.waves))
          log('info', `Wave format saved: ${path}`)
        })
      case 'do':
        if (depth >= MAX_DO_DEPTH) return { error: `do ${c.path}: more than ${MAX_DO_DEPTH} scripts running inside one another.` }
        return withFile(c.path, async (path) => runScript(c.path, splitDoScript(await api.readFile(path)), depth + 1))
    }
  }

  /**
   * Run a command line: show it in the Transcript, execute it and report its failure. The promise
   * resolves when the command is over. `script` tells where the line comes from when a script is
   * running it: the failure is then reported with that file and line.
   */
  const runCommand = async (raw: string, script?: ScriptOrigin): Promise<void> => {
    const c = parseCommand(raw, session.timeUnit)
    if (!('kind' in c && c.kind === 'clear')) log('cmd', raw)
    let failure: Failure | void
    if ('error' in c) failure = c
    else {
      try {
        failure = await execute(c, script?.depth ?? 0)
      } catch (e) {
        failure = { error: errorMessage(e) }
      }
    }
    if (!failure) return
    if (script) log('err', `** Error: ${script.file}(${script.line}): ${failure.error.replace(/^\*\* Error:\s*/, '')}`)
    else if (!failure.reported) log('err', failure.error)
  }
  /** the `runCommand` of the latest render: the one a script must call, since its own is from the render it started in */
  const latestRunCommand = useRef(runCommand)
  latestRunCommand.current = runCommand

  /**
   * Run the commands of the script `file` in order, each one after the previous is over and its
   * effects are rendered. A command that fails is reported and the script goes on.
   */
  const runScript = async (file: string, commands: DoCommand[], depth: number) => {
    for (const { line, text } of commands) {
      await rendered()
      await latestRunCommand.current(text, { file, line, depth })
    }
  }

  // ---------- menus (native on macOS, the title bar's MenuBar elsewhere) ----------
  const { activeTab } = editor
  const hasProject = !!project.dir
  const busy = !!sim.busy
  const canSave = !!activeTab && editor.dirty.has(activeTab.path)
  const disabledActions: Partial<Record<MenuAction, boolean>> = {
    save: !canSave,
    // Compile Selected acts on the file of the active editor tab
    'compile-selected': !hasProject || busy || !activeTab,
    'compile-out-of-date': !hasProject || busy,
    'compile-all': !hasProject || busy,
    'start-simulation': !hasProject || busy,
    run: !hasProject || busy,
    'run-all': !hasProject || busy,
    break: !busy,
    restart: !hasProject,
    'new-file': !hasProject,
    'export-wave-image': !sim.vcd,
    'export-vsim': !hasProject
  }
  const isMenuItemDisabled = (item: MenuEntry) => 'action' in item && !!disabledActions[item.action]
  /** a panel item of the View menu is marked while its panel is shown; a theme item, while its theme is the chosen one */
  const isMenuItemChecked = (item: MenuEntry) =>
    'action' in item && (PANELS.some((p) => PANEL_ACTION[p] === item.action && layout.panels[p].visible) || THEME_ACTION[themeChosen] === item.action)
  const togglePanelShown = (panel: PanelId) => changeLayout((l) => togglePanel(l, panel))

  const handlers = useRef<Record<MenuAction, () => void>>({} as never)
  handlers.current = {
    'new-project': () => void newProject(),
    'open-folder': () => void openFolder(),
    'open-file': () => void openFileOrAdd(),
    'open-vcd': () => void sim.openVcd(),
    save: saveActive,
    'compile-selected': () => void (activeTab && sim.compile('selected', activeTab.path)),
    'compile-out-of-date': () => void sim.compile('out-of-date'),
    'compile-all': () => void sim.compile('all'),
    'start-simulation': () => setStartingSim(true),
    run: () => void sim.run('step'),
    'run-all': () => void sim.run('all'),
    restart: sim.restart,
    break: () => void sim.breakRun(),
    'new-file': () => void newFile(),
    'save-wave-format': () => void saveWaveFormat(),
    'load-wave-format': () => void loadWaveFormat(),
    'export-wave-image': exportImageDialog,
    'export-vsim': () => setExportingVsim(true),
    'toggle-project': () => togglePanelShown('project'),
    'toggle-objects': () => togglePanelShown('objects'),
    'toggle-transcript': () => togglePanelShown('transcript'),
    'reset-layout': () => changeLayout(resetLayout),
    'maximize-panel': maximizeActive,
    'theme-dark': () => setThemeChoice('dark'),
    'theme-light': () => setThemeChoice('light'),
    'theme-system': () => setThemeChoice('system')
  }
  useEffect(() => api.onMenu((a) => handlers.current[a]?.()), [])

  /** Run a menu item (from the menu bar or from its shortcut) unless it is disabled. */
  const runMenuItem = useRef<(item: MenuEntry) => void>(() => {})
  runMenuItem.current = (item) => {
    if (isMenuItemDisabled(item)) return
    if ('action' in item) handlers.current[item.action]()
    else void api.appCommand(item.command)
  }

  // Outside macOS there is no native menu, so the shortcuts of MENU are matched here.
  useEffect(() => {
    if (!windowInfo || windowInfo.platform === 'darwin') return
    const { platform } = windowInfo
    const onKey = (ev: KeyboardEvent) => {
      if (!entryForKey(ev, platform)) return
      // like a native accelerator, a menu shortcut never reaches the page (e.g. the editor's own
      // bindings); that includes the repeats of a held key, which run nothing
      ev.preventDefault()
      ev.stopPropagation()
      const item = entryToRun(ev, platform)
      if (item) runMenuItem.current(item)
    }
    // capture phase: runs before the editor can handle or stop the event
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [windowInfo])

  // ---------- movable panels ----------
  /** header and content of each movable panel */
  const panelViews: Record<PanelId, { title: ReactNode; className?: string; body: ReactNode }> = {
    project: {
      // the tabs stand for the title
      title: (
        <div className="side-tabs">
          {SIDE_TABS.map((t) => (
            <button
              key={t.id}
              className={'side-tab' + (shownSideTab === t.id ? ' active' : '')}
              disabled={t.id === 'sim' && !sim.vcd}
              onClick={() => setSideTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      ),
      body: (
        <div className="side-body">
          {shownSideTab === 'project' && (
            <ProjectPanel
              dir={project.dir}
              files={project.files}
              status={sim.status}
              active={editor.active}
              dirty={editor.dirty}
              onOpen={(p) => editor.openFile(p)}
              onContextMenu={fileMenu}
              onOpenFolder={openFolder}
              onNewProject={newProject}
              onOpenFile={openFileOrAdd}
              onNewFile={newFile}
              onRefresh={() => project.refresh()}
            />
          )}
          {shownSideTab === 'library' && (
            <LibraryPanel files={project.files} status={sim.status} top={project.top} onTop={setTopFromLibrary} onOpen={(p) => editor.openFile(p)} />
          )}
          {shownSideTab === 'sim' && sim.vcd && <SimPanel data={sim.vcd} instance={instance} onSelect={setInstance} onAdd={addInstanceSignals} />}
        </div>
      )
    },
    objects: {
      title: 'Objects',
      body: sim.vcd ? (
        <ObjectsPanel data={sim.vcd} instance={instance} ports={instancePorts} waveView={waveView} onAdd={addInstanceSignals} />
      ) : (
        <div className="dim pad">No simulation loaded — run first.</div>
      )
    },
    transcript: {
      title: 'Transcript',
      // `bottom` is the class the smoke test and the interface scripts find the command field by, in any region
      className: 'bottom',
      body: <Transcript lines={lines} prompt={sim.vcd ? 'VSIM>' : 'ModelSim>'} onCommand={(raw) => void runCommand(raw)} onJump={(f, l, c) => editor.openFile(f, l, c)} />
    }
  }
  const [left, right, bottom] = REGIONS.map((region) => {
    const panels = panelsIn(layout, region)
    return panels.length ? <RegionView region={region} panels={panels} size={layout.sizes[region]} hosts={panelHosts} /> : null
  })

  // ---------- layout ----------
  return (
    <div className={'app' + (windowInfo ? ` platform-${windowInfo.platform}` : '')}>
      <TitleBar
        info={windowInfo}
        projectDir={project.dir}
        isMenuItemDisabled={isMenuItemDisabled}
        isMenuItemChecked={isMenuItemChecked}
        onMenuItem={(item) => runMenuItem.current(item)}
      />
      <Toolbar
        platform={windowInfo?.platform ?? null}
        hasProject={hasProject}
        canSave={canSave}
        busy={busy}
        std={sim.std}
        top={project.top}
        entities={project.entities}
        runLength={sim.runLength}
        simTime={sim.simTime}
        onOpenFolder={openFolder}
        onOpenFile={openFileOrAdd}
        onNewFile={newFile}
        onSave={saveActive}
        onCompile={() => sim.compile('out-of-date')}
        onCompileAll={() => sim.compile('all')}
        onStd={sim.setStd}
        onTop={selectTop}
        onStartSimulation={() => setStartingSim(true)}
        onRunLength={sim.setRunLength}
        onRun={() => sim.run('step')}
        onRunAll={() => sim.run('all')}
        onBreak={sim.breakRun}
        onRestart={sim.restart}
        onOpenVcd={sim.openVcd}
      />

      <div className={'workspace' + (maximized ? ' maximized' : '')}>
        {left}
        {left && <div className="resizer x" onMouseDown={drag('left')} />}
        <div className="middle">
          <main className={'center' + (maximized === 'center' ? ' maximized' : '')}>
            <div className="tabs" onDoubleClick={(e) => !(e.target as Element).closest('.close') && toggleMaximized('center')}>
              <div className={'tab wave-tab' + (editor.active === WAVE_TAB ? ' active' : '')} onClick={() => editor.setActive(WAVE_TAB)}>
                <WaveIcon /> Wave
              </div>
              {editor.tabs.map((t) => (
                <div key={t.path} className={'tab' + (editor.active === t.path ? ' active' : '')} onClick={() => editor.setActive(t.path)} title={t.path}>
                  {fileName(t.path)}
                  {t.content !== t.saved ? ' •' : ''}
                  <span
                    className="close"
                    onClick={(e) => {
                      e.stopPropagation()
                      editor.closeTab(t.path)
                    }}
                  >
                    <CloseIcon />
                  </span>
                </div>
              ))}
            </div>
            <div className="content">
              <div className="pane" style={{ display: editor.active === WAVE_TAB ? 'flex' : 'none' }}>
                <Waveform
                  data={sim.vcd}
                  waves={session.waves}
                  onWavesChange={session.setWaves}
                  title={sim.vcdTitle}
                  forced={new Set(session.forces.map((f) => `/${project.top}/${f.signal}`))}
                  onForce={forceDialog}
                  onNoForce={(key) => void runCommand(`noforce ${key.split('/').pop()}`)}
                  onInsertDivider={insertDividerDialog}
                  onRenameDivider={renameDividerDialog}
                  onGroup={groupDialog}
                  onRenameGroup={renameGroupDialog}
                  cursors={session.cursors}
                  onCursorsChange={session.saveCursors}
                  onExportImage={exportImageDialog}
                  imageSource={waveImage}
                  control={waveControl}
                  waveView={waveView}
                  objectsShown={layout.panels.objects.visible}
                  onToggleObjects={() => togglePanelShown('objects')}
                />
              </div>
              {activeTab && (
                <div className="pane">
                  <EditorPane
                    path={activeTab.path}
                    value={activeTab.content}
                    diagnostics={sim.diagnostics}
                    reveal={editor.reveal}
                    onChange={(v) => editor.edit(activeTab.path, v)}
                  />
                </div>
              )}
            </div>
          </main>
          {bottom && <div className="resizer y" onMouseDown={drag('bottom')} />}
          {bottom}
        </div>
        {right && <div className="resizer x" onMouseDown={drag('right')} />}
        {right}
        <DropZones drag={panelDrag.drag} />
      </div>
      {/* drawn into the element of each panel, wherever the arrangement has put it */}
      {PANELS.filter((p) => layout.panels[p].visible).map((p) =>
        createPortal(
          <Panel
            id={p}
            title={panelViews[p].title}
            region={layout.panels[p].region}
            className={panelViews[p].className}
            onMove={(region) => changeLayout((l) => movePanel(l, p, region))}
            onHide={() => togglePanelShown(p)}
            onDragStart={(e) => panelDrag.start(p, e)}
            onMaximize={() => toggleMaximized(p)}
          >
            {panelViews[p].body}
          </Panel>,
          panelHosts[p],
          p
        )
      )}

      {prompt && <PromptDialog prompt={prompt} onChange={setPrompt} onClose={() => setPrompt(null)} />}
      {startingSim && project.dir && (
        <StartSimulationDialog
          dir={project.dir}
          std={sim.std}
          top={project.top}
          arch={session.arch}
          timeUnit={session.timeUnit}
          needsCompile={sim.needsCompile || editor.dirty.size > 0}
          busy={busy}
          onCompile={() => sim.compile('out-of-date')}
          // the choice is a `vsim` command: it is shown in the Transcript and takes the same path as a typed one
          onOk={(entity, arch, unit) => void runCommand(`vsim -t ${unit} work.${entity}${arch ? `(${arch})` : ''}`)}
          onClose={() => setStartingSim(false)}
        />
      )}
      {exportingVsim && project.dir && (
        <ExportDialog
          files={project.files}
          top={project.top}
          ghdlAvailable={!!ghdl.path}
          // the choice is an `export vsim` command: it is shown in the Transcript and takes the same path as a typed one
          onExport={(entity, mode) => void runCommand(`export vsim -${mode} ${entity}`)}
          onClose={() => setExportingVsim(false)}
        />
      )}
      {exportingImage && <ExportImageDialog onExport={(background) => void exportImage(background)} onClose={() => setExportingImage(false)} />}

      <StatusBar busy={sim.busy} diagnostics={sim.diagnostics} top={project.top} arch={session.arch} std={sim.std} ghdl={ghdl} />
    </div>
  )
}
