/**
 * The contract between the interface (renderer) and the main process.
 *
 * Every request/response method of `Api` is an IPC channel with the same name: the preload
 * exposes it as `window.api.<method>` and main registers a handler for it (main/ipc/handlers.ts).
 * The `Handlers` type makes a missing or mistyped handler a compile error.
 */
import type { Diagnostic, ProjectFile, Std } from './project'
import type { ForceCmd } from './simulation/force'

/** Transcript line categories (colour and prefix in the interface). */
export type LogKind = 'cmd' | 'out' | 'err' | 'info' | 'ok' | 'warn'

/** Menu items executed by the interface (see shared/menu.ts). */
export type MenuAction =
  | 'new-project'
  | 'open-folder'
  | 'open-file'
  | 'open-vcd'
  | 'save'
  | 'compile-selected'
  | 'compile-out-of-date'
  | 'compile-all'
  | 'start-simulation'
  | 'run'
  | 'run-all'
  | 'restart'
  | 'break'
  | 'new-file'
  | 'save-wave-format'
  | 'load-wave-format'
  | 'export-wave-image'
  | 'export-vsim'
  | 'toggle-project'
  | 'toggle-objects'
  | 'toggle-transcript'
  | 'reset-layout'
  | 'maximize-panel'
  | 'theme-dark'
  | 'theme-light'
  | 'theme-system'

/** Items of the right-click menu of a project file. */
export type FileAction = 'open' | 'compile' | 'rename' | 'duplicate' | 'reveal' | 'copy-path' | 'set-top' | 'trash'

/**
 * Which files a compilation analyses: `all` wipes the work library and analyses every file;
 * `selected` analyses only the files given; `out-of-date` analyses the first file changed since
 * its last analysis and every file after it in compile order.
 */
export type CompileMode = 'all' | 'selected' | 'out-of-date'

/** Window controls and view commands the interface's title bar and menus can request. */
export type AppCommand =
  | 'minimize'
  | 'toggle-maximize'
  | 'close'
  | 'toggle-fullscreen'
  | 'zoom-in'
  | 'zoom-out'
  | 'zoom-reset'
  | 'toggle-devtools'
  | 'open-ghdl-docs'

export interface WindowInfo {
  platform: 'darwin' | 'linux' | 'win32'
  /** true when the window has no system frame and the interface draws the window controls */
  customFrame: boolean
  maximized: boolean
  /** true when time measurement is on (see PERF_ENV); `perf:` lines then go to the Transcript */
  perf: boolean
}

/** Environment variable that turns time measurement on when set to `1`. Off by default. */
export const PERF_ENV = 'VHDLSIM_PERF'

export interface CompileResult {
  ok: boolean
  diagnostics: Diagnostic[]
  /** files that did not compile */
  failed: string[]
  /** files analysed in this compilation (the ones that failed included), in compile order */
  compiled: string[]
}

export interface SimulateResult {
  ok: boolean
  vcdPath?: string
  /** true when the run used the generated force testbench */
  forced?: boolean
}

export interface SynthesizeResult {
  ok: boolean
  /** the synthesized design as VHDL text; present when `ok` */
  vhdl?: string
}

/** One design unit of a compiled library, as GHDL lists it (`ghdl --dir`). Names in lower case. */
export interface LibraryUnit {
  kind: 'entity' | 'architecture' | 'package' | 'package body' | 'configuration'
  name: string
  /** the entity an architecture (or a configuration) belongs to */
  of?: string
}

export interface GhdlStatus {
  path: string | null
  version: string | null
  /** installation hint when GHDL was not found */
  hint: string
}

export interface Api {
  // --- dialogs and menus (native UI owned by main) ---
  openFolderDialog(): Promise<string | null>
  openVcdDialog(): Promise<string | null>
  openFileDialog(): Promise<string | null>
  newProjectDialog(): Promise<{ dir: string; files: string[] } | null>
  addFilesToProject(dir: string): Promise<string[]>
  fileContextMenu(path: string, topEntity: string | null): Promise<FileAction | null>
  /**
   * Ask where to save a text file and write `content` there. `defaultName` is the suggested file
   * name, or an absolute path to also choose the folder the dialog opens in; its extension is the
   * filter of the dialog, unless `extensions` (no dot, e.g. `['vsim']`) names the ones to offer.
   * Gives the path written, or `null` when the dialog is cancelled.
   */
  saveTextDialog(defaultName: string, content: string, extensions?: string[]): Promise<string | null>
  /**
   * Ask where to save a PNG image and write it there. `defaultName` is the suggested file name, or
   * an absolute path to also choose the folder the dialog opens in; `dataBase64` is the content of
   * the file in base64. The file is written only at the path chosen in the dialog. Gives that path,
   * or `null` when the dialog is cancelled.
   */
  savePngDialog(defaultName: string, dataBase64: string): Promise<string | null>
  /** Ask for a text file with one of `extensions` (no dot, e.g. `['do']`) and read it; `null` when the dialog is cancelled. */
  openTextDialog(extensions: string[]): Promise<{ path: string; content: string } | null>
  // --- project and files ---
  lastProject(): Promise<string | null>
  setLastProject(dir: string): Promise<void>
  listProject(dir: string): Promise<ProjectFile[]>
  readFile(path: string): Promise<string>
  /** Like `readFile`, but a file that does not exist gives `null` instead of an error. */
  readFileIfExists(path: string): Promise<string | null>
  writeFile(path: string, content: string): Promise<void>
  createFile(dir: string, name: string): Promise<string>
  renameFile(path: string, newName: string): Promise<string>
  duplicateFile(path: string): Promise<string>
  trashFile(path: string): Promise<boolean>
  // --- GHDL ---
  ghdlStatus(): Promise<GhdlStatus>
  /**
   * Compile `files` (absolute paths) of the project `dir`. `mode` defaults to `'all'`; with
   * `'out-of-date'`, `files` must be every file of the project.
   */
  compile(dir: string, files: string[], std: Std, mode?: CompileMode): Promise<CompileResult>
  /**
   * Simulate the entity `top` of the project `dir` from 0 up to `stopFs` femtoseconds, or until the
   * testbench stops (`'all'`). `arch` names the architecture to elaborate; without it GHDL takes
   * the one analysed last.
   */
  simulate(dir: string, top: string, stopFs: number | 'all', std: Std, forces?: ForceCmd[], arch?: string): Promise<SimulateResult>
  /**
   * Synthesize the entity `top` of the project `dir`, which must be compiled already, into plain
   * VHDL text (`vhdl`). On failure `ok` is false and the reasons go to the Transcript.
   */
  synthesize(dir: string, top: string, std: Std): Promise<SynthesizeResult>
  /** List the design units compiled in the `work` library of the project `dir`; empty when nothing was compiled. */
  listLibrary(dir: string, std: Std): Promise<LibraryUnit[]>
  stop(): Promise<boolean>
  // --- window ---
  windowInfo(): Promise<WindowInfo>
  appCommand(cmd: AppCommand): Promise<void>
  /**
   * Tell main the background color of the theme in use, as `#rrggbb`: the window takes it now and
   * the next one opens with it (kept in the preferences). Any other text is ignored.
   */
  setThemeBackground(color: string): Promise<void>
  // --- events pushed by main; return an unsubscribe function ---
  onLog(cb: (kind: LogKind, text: string) => void): () => void
  onMenu(cb: (action: MenuAction) => void): () => void
  /** Fires when the window is maximized (true) or restored (false). */
  onWindowState(cb: (maximized: boolean) => void): () => void
}

export type InvokeMethod = Exclude<keyof Api, 'onLog' | 'onMenu' | 'onWindowState'>

/** Implementation of every request/response method, as registered in main. */
export type Handlers = {
  [K in InvokeMethod]: (...args: Parameters<Api[K]>) => ReturnType<Api[K]> | Awaited<ReturnType<Api[K]>>
}

// A Record forces this list to name every method exactly once.
const METHODS: Record<InvokeMethod, true> = {
  openFolderDialog: true,
  openVcdDialog: true,
  openFileDialog: true,
  newProjectDialog: true,
  addFilesToProject: true,
  fileContextMenu: true,
  saveTextDialog: true,
  savePngDialog: true,
  openTextDialog: true,
  lastProject: true,
  setLastProject: true,
  listProject: true,
  readFile: true,
  readFileIfExists: true,
  writeFile: true,
  createFile: true,
  renameFile: true,
  duplicateFile: true,
  trashFile: true,
  ghdlStatus: true,
  compile: true,
  simulate: true,
  synthesize: true,
  listLibrary: true,
  stop: true,
  windowInfo: true,
  appCommand: true,
  setThemeBackground: true
}
export const INVOKE_METHODS = Object.keys(METHODS) as InvokeMethod[]

/** Channels of events pushed from main to the interface. */
export const EVENTS = { log: 'log', menu: 'menu', windowState: 'windowState' } as const
