/**
 * Runs the interface scripts of tests/ui/*.ui.mjs (npm run test:ui), one Electron per script, on
 * top of the smoke test of src/main/app/smoke.ts. Needs a build in out/; does not build by itself.
 *
 *   node scripts/ui-test.mjs [name ...]   run all scripts, or only the named ones
 *   VHDLSIM_UI_VISIBLE=1                  use the real screen instead of the virtual one (xvfb)
 *
 * A script's default export is `{ name, cmds?, wait?, js, expect }`:
 *   name     unique id; also the name of the screenshot in out/ui-shots/
 *   cmds     Transcript commands typed before `js`; omitted = Run -All, [] = nothing
 *   wait     pause in ms between the commands and `js` (default 500)
 *   js       expression evaluated in the page (may be a promise)
 *   expect   receives the text printed after `smoke js => ` and returns true or false
 */
import { spawn } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const scriptsDir = join(root, 'tests', 'ui')
const shotsDir = join(root, 'out', 'ui-shots')
const exampleDir = join(root, 'examples', 'counter')
const electron = join(root, 'node_modules', '.bin', 'electron')

const TIMEOUT_MS = 90_000
const DEFAULT_WAIT_MS = 500
const RESULT_PREFIX = 'smoke js => '
const ERROR_PREFIX = 'ERR '
const SMOKE_ENV = ['VHDLSIM_SMOKE', 'VHDLSIM_PROJECT', 'VHDLSIM_SMOKE_CMDS', 'VHDLSIM_SMOKE_WAIT', 'VHDLSIM_SMOKE_JS', 'VHDLSIM_SMOKE_CLICKS']

/** Absolute path of `command` in PATH, or null. */
function findInPath(command) {
  for (const dir of (process.env.PATH ?? '').split(delimiter)) {
    if (dir && existsSync(join(dir, command))) return join(dir, command)
  }
  return null
}

/** Load the scripts, sorted by file name; with `names`, only those (unknown names are an error). */
async function loadScripts(names) {
  const files = readdirSync(scriptsDir).filter((f) => f.endsWith('.ui.mjs')).sort()
  const all = []
  for (const f of files) all.push((await import(pathToFileURL(join(scriptsDir, f)).href)).default)
  if (!names.length) return all
  const unknown = names.filter((n) => !all.some((s) => s.name === n))
  if (unknown.length) throw new Error(`Unknown script(s): ${unknown.join(', ')}. Available: ${all.map((s) => s.name).join(', ')}`)
  return all.filter((s) => names.includes(s.name))
}

/**
 * Start Electron for one script and wait for it to quit.
 * Returns the text after `smoke js => `, or null when the line never came (crash or timeout).
 */
function runElectron(script, projectDir, xvfb) {
  const env = { ...process.env }
  // nothing from the caller's shell may leak into the run: unset CMDS means Run -All
  for (const k of SMOKE_ENV) delete env[k]
  env.VHDLSIM_SMOKE = join(shotsDir, `${script.name}.png`)
  env.VHDLSIM_PROJECT = projectDir
  env.VHDLSIM_SMOKE_WAIT = String(script.wait ?? DEFAULT_WAIT_MS)
  env.VHDLSIM_SMOKE_JS = script.js
  if (script.cmds) env.VHDLSIM_SMOKE_CMDS = script.cmds.join(';')

  const args = ['.', '--no-sandbox']
  let command = electron
  if (xvfb) {
    // under WSLg a Wayland display is also available and Electron would prefer it, showing the
    // window on the real screen; force X11 so that it lands on the virtual server
    delete env.WAYLAND_DISPLAY
    args.push('--ozone-platform=x11')
    args.unshift('-a', '-s', '-screen 0 1600x1000x24', electron)
    command = xvfb
  }

  return new Promise((done) => {
    // detached: own process group, so a timeout can kill xvfb-run, Xvfb and Electron together
    const child = spawn(command, args, { cwd: root, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let output = ''
    child.stdout.on('data', (d) => (output += d))
    child.stderr.on('data', (d) => (output += d))
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      try {
        process.kill(-child.pid, 'SIGKILL')
      } catch {
        // already gone
      }
    }, TIMEOUT_MS)
    const finish = (error) => {
      clearTimeout(timer)
      const line = output.split('\n').find((l) => l.startsWith(RESULT_PREFIX))
      done({ value: line ? line.slice(RESULT_PREFIX.length).trimEnd() : null, timedOut, error, output })
    }
    child.on('error', (e) => finish(String(e)))
    child.on('close', () => finish(null))
  })
}

/** Run one script on a fresh copy of the example project; returns `{ ok, shown }`. */
async function runScript(script, xvfb) {
  // always a copy: the app saves open editors on Run, and examples/ is versioned
  const projectDir = mkdtempSync(join(tmpdir(), 'vhdlsim-ui-'))
  try {
    cpSync(exampleDir, projectDir, { recursive: true })
    const r = await runElectron(script, projectDir, xvfb)
    if (r.value === null) {
      const why = r.timedOut ? `timeout after ${TIMEOUT_MS / 1000} s` : (r.error ?? 'no "smoke js =>" line')
      return { ok: false, shown: `(${why})\n${r.output.split('\n').slice(-15).join('\n')}` }
    }
    // smoke.ts prints a rejected or throwing `js` as "ERR <error>": never a pass, whatever `expect` says
    if (r.value.startsWith(ERROR_PREFIX)) return { ok: false, shown: r.value }
    let ok = false
    try {
      ok = !!script.expect(r.value)
    } catch (e) {
      return { ok: false, shown: `${r.value} (expect threw: ${e})` }
    }
    return { ok, shown: r.value }
  } finally {
    rmSync(projectDir, { recursive: true, force: true })
  }
}

async function main() {
  if (!existsSync(join(root, 'out', 'main', 'index.js'))) throw new Error('No build in out/. Run "npm run test:ui" (it builds first) or "npm run build".')
  const visible = process.env.VHDLSIM_UI_VISIBLE === '1'
  const xvfb = visible ? null : findInPath('xvfb-run')
  if (!visible && !xvfb) {
    throw new Error(
      'xvfb-run not found, so there is no virtual screen. Either install it (sudo apt install xvfb) ' +
        'or run on the real screen with VHDLSIM_UI_VISIBLE=1.'
    )
  }
  const scripts = await loadScripts(process.argv.slice(2))
  mkdirSync(shotsDir, { recursive: true })
  console.log(`ui-test: ${scripts.length} script(s), ${xvfb ? `virtual screen (${xvfb})` : 'real screen'}`)
  let failed = 0
  for (const script of scripts) {
    const { ok, shown } = await runScript(script, xvfb)
    if (!ok) failed++
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${script.name}  ${shown}`)
  }
  console.log(failed ? `ui-test: ${failed} of ${scripts.length} failed` : `ui-test: all ${scripts.length} passed`)
  process.exitCode = failed ? 1 : 0
}

main().catch((e) => {
  console.error(`ui-test: ${e.message}`)
  process.exitCode = 2
})
