/**
 * Root component. It composes the feature hooks, connects them where one feature needs another
 * (e.g. compiling saves the editors), executes Transcript commands and lays out the window.
 * Feature logic lives in features/*; this file should only wire and render.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { GhdlStatus, MenuAction, WindowInfo } from '@shared/contract'
import { entryForKey, entryToRun, type MenuEntry } from '@shared/menu'
import type { ProjectFile } from '@shared/project'
import { formatTime } from '@shared/waveform/time'
import { api, errorMessage } from '../services/api'
import EditorPane from '../features/editor/EditorPane'
import { useEditorTabs, WAVE_TAB } from '../features/editor/useEditorTabs'
import ProjectPanel from '../features/project/ProjectPanel'
import { useProject } from '../features/project/useProject'
import { suggestedForceValue } from '../features/simulation/checks'
import { useSession } from '../features/simulation/useSession'
import { useSimulation } from '../features/simulation/useSimulation'
import { parseCommand, type Command } from '../features/transcript/commands'
import { HELP } from '../features/transcript/help'
import Transcript from '../features/transcript/Transcript'
import { useTranscript } from '../features/transcript/useTranscript'
import type { ImageBackground } from '../features/waveform/exportImage'
import Waveform, { type WaveImageSource } from '../features/waveform/Waveform'
import { fromWaveDo, matchKeyCase, toWaveDo } from '../features/waveform/waveFormat'
import { addSignals, addToGroup, groupItems, insertDivider, matchSignals, renameDivider, renameGroup, setRadixAll, signalKey } from '../features/waveform/waveItems'
import { CloseIcon, WaveIcon } from '../ui/icons'
import ExportImageDialog from './ExportImageDialog'
import PromptDialog, { type Prompt } from './PromptDialog'
import StatusBar from './StatusBar'
import TitleBar from './TitleBar'
import Toolbar from './Toolbar'
import { useSplitters } from './useSplitters'

const fileName = (p: string) => p.split('/').pop()!

export default function App() {
  const { lines, log, clear } = useTranscript()
  const project = useProject()
  const editor = useEditorTabs(log)
  const session = useSession(project.dir, project.top, log)
  const sim = useSimulation({
    log,
    dir: project.dir,
    top: project.top,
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
  const { leftW, bottomH, drag } = useSplitters()
  const [prompt, setPrompt] = useState<Prompt | null>(null)
  const [exportingImage, setExportingImage] = useState(false)
  /** set by the wave window: renders what it shows as a PNG image */
  const waveImage = useRef<WaveImageSource | null>(null)
  const [ghdl, setGhdl] = useState<Pick<GhdlStatus, 'path' | 'version'>>({ path: null, version: null })
  const [windowInfo, setWindowInfo] = useState<WindowInfo | null>(null)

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

  /** Run `work` on the absolute path of a file named in a Transcript command; a relative name is under the project folder. */
  const withFile = async (name: string, work: (path: string) => Promise<void>) => {
    const absolute = /^(\/|[A-Za-z]:[\\/])/.test(name)
    if (!absolute && !project.dir) return log('err', `No project open: give the full path of ${name}.`)
    try {
      await work(absolute ? name : `${project.dir}/${name}`)
    } catch (e) {
      log('err', errorMessage(e))
    }
  }

  // ---------- Transcript commands ----------
  const execute = (c: Command) => {
    switch (c.kind) {
      case 'help':
        return HELP.forEach((h) => log('info', h))
      case 'clear':
        return clear()
      case 'compile':
        return void sim.compile()
      case 'vsim':
        if (!project.entities.some((e) => e.name === c.entity)) log('warn', `Entity "${c.entity}" not found in project files (using it anyway).`)
        selectTop(c.entity)
        return log('info', `Top-level set to ${c.entity}. Use "run" to simulate.`)
      case 'run':
        return void (c.mode === 'all' ? sim.run('all') : sim.run('step', c.lengthFs))
      case 'restart':
        return sim.restart()
      case 'break':
        return void sim.breakRun()
      case 'delete-wave':
        return session.setWaves([])
      case 'add-wave': {
        if (!sim.vcd) return log('err', 'No simulation data yet — run first.')
        const found = matchSignals(c.pattern, project.top, sim.vcd.signals)
        if (!found.length) return log('warn', `No signals match ${c.pattern}.`)
        session.setWaves((ws) => addSignals(ws, found, { radix: c.radix, color: c.color }))
        return editor.setActive(WAVE_TAB)
      }
      case 'add-divider':
        session.setWaves((ws) => insertDivider(ws, c.label))
        return editor.setActive(WAVE_TAB)
      case 'add-group': {
        if (!sim.vcd) return log('err', 'No simulation data yet — run first.')
        const signals = sim.vcd.signals
        const found = c.patterns.flatMap((p) => matchSignals(p, project.top, signals))
        if (!found.length) return log('warn', `No signals match ${c.patterns.join(' ')}.`)
        session.setWaves((ws) => addToGroup(ws, c.name, found))
        return editor.setActive(WAVE_TAB)
      }
      case 'radix':
        return session.setWaves((ws) => setRadixAll(ws, c.radix))
      case 'list-forces':
        return sim.listForces()
      case 'force':
        return sim.force(c.args)
      case 'noforce':
        return sim.noforce(c.names)
      case 'std':
        return sim.setStd(c.std)
      case 'write-format':
        return void withFile(c.path, async (path) => {
          await api.writeFile(path, toWaveDo(session.waves))
          log('info', `Wave format saved: ${path}`)
        })
      case 'do':
        return void withFile(c.path, async (path) => applyWaveFormat(path, await api.readFile(path)))
    }
  }

  const runCommand = (raw: string) => {
    const c = parseCommand(raw)
    if (!('kind' in c && c.kind === 'clear')) log('cmd', raw)
    if ('error' in c) log('err', c.error)
    else execute(c)
  }

  // ---------- menus (native on macOS, the title bar's MenuBar elsewhere) ----------
  const { activeTab } = editor
  const hasProject = !!project.dir
  const busy = !!sim.busy
  const canSave = !!activeTab && editor.dirty.has(activeTab.path)
  const disabledActions: Partial<Record<MenuAction, boolean>> = {
    save: !canSave,
    compile: !hasProject || busy,
    run: !hasProject || busy,
    'run-all': !hasProject || busy,
    break: !busy,
    restart: !hasProject,
    'new-file': !hasProject,
    'export-wave-image': !sim.vcd
  }
  const isMenuItemDisabled = (item: MenuEntry) => 'action' in item && !!disabledActions[item.action]

  const handlers = useRef<Record<MenuAction, () => void>>({} as never)
  handlers.current = {
    'new-project': () => void newProject(),
    'open-folder': () => void openFolder(),
    'open-file': () => void openFileOrAdd(),
    'open-vcd': () => void sim.openVcd(),
    save: saveActive,
    compile: () => void sim.compile(),
    run: () => void sim.run('step'),
    'run-all': () => void sim.run('all'),
    restart: sim.restart,
    break: () => void sim.breakRun(),
    'new-file': () => void newFile(),
    'save-wave-format': () => void saveWaveFormat(),
    'load-wave-format': () => void loadWaveFormat(),
    'export-wave-image': exportImageDialog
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

  // ---------- layout ----------
  return (
    <div
      className={'app' + (windowInfo ? ` platform-${windowInfo.platform}` : '')}
      style={{ gridTemplateColumns: `${leftW}px 4px 1fr`, gridTemplateRows: `30px 44px 1fr 4px ${bottomH}px 22px` }}
    >
      <TitleBar info={windowInfo} projectDir={project.dir} isMenuItemDisabled={isMenuItemDisabled} onMenuItem={(item) => runMenuItem.current(item)} />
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
        onCompile={() => sim.compile()}
        onStd={sim.setStd}
        onTop={selectTop}
        onRunLength={sim.setRunLength}
        onRun={() => sim.run('step')}
        onRunAll={() => sim.run('all')}
        onBreak={sim.breakRun}
        onRestart={sim.restart}
        onOpenVcd={sim.openVcd}
      />

      <aside className="left">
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
      </aside>
      <div className="resizer x" onMouseDown={drag('x')} />

      <main className="center">
        <div className="tabs">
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
              onNoForce={(key) => runCommand(`noforce ${key.split('/').pop()}`)}
              onInsertDivider={insertDividerDialog}
              onRenameDivider={renameDividerDialog}
              onGroup={groupDialog}
              onRenameGroup={renameGroupDialog}
              cursors={session.cursors}
              onCursorsChange={session.saveCursors}
              onExportImage={exportImageDialog}
              imageSource={waveImage}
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

      <div className="resizer y" onMouseDown={drag('y')} />
      <section className="bottom">
        <Transcript lines={lines} prompt={sim.vcd ? 'VSIM>' : 'ModelSim>'} onCommand={runCommand} onJump={(f, l, c) => editor.openFile(f, l, c)} />
      </section>

      {prompt && <PromptDialog prompt={prompt} onChange={setPrompt} onClose={() => setPrompt(null)} />}
      {exportingImage && <ExportImageDialog onExport={(background) => void exportImage(background)} onClose={() => setExportingImage(false)} />}

      <StatusBar busy={sim.busy} diagnostics={sim.diagnostics} top={project.top} std={sim.std} ghdl={ghdl} />
    </div>
  )
}
