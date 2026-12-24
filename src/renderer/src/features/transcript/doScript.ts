/**
 * Splitting of a `.do` script into the Transcript commands it holds, one per line. Pure: reading
 * the file and running the commands is done by App. Tcl itself (variables, `if`, `proc`, loops) is
 * not understood: such a line comes out as a command, and fails as an unknown one when it runs.
 */

/** One command of a script. */
export interface DoCommand {
  /** number of the line the command starts at in the file, from 1 */
  line: number
  /** the command as written, without the blanks around it */
  text: string
}

/** How many `do` may be running inside one another; the script typed in the Transcript is level 1. */
export const MAX_DO_DEPTH = 8

/** Commands ModelSim writes in its scripts that have nothing to do here: dropped without a warning. */
const IGNORED = /^(onerror|quietly|update|treeupdate|waverestorecursors|waverestorezoom|vlib|vmap|configure\s+wave)(\s|$)/i

/**
 * Give the commands of the text of a `.do` file, in order. Blank lines, comments (`#` at the start
 * of the line) and the commands of `IGNORED` are left out; a line ending in `\` continues on the
 * next one and counts as the line it starts at.
 */
export function splitDoScript(text: string): DoCommand[] {
  const commands: DoCommand[] = []
  const lines = text.split(/\r?\n/)
  for (let n = 0; n < lines.length; n++) {
    const line = n + 1
    let command = lines[n]
    while (command.endsWith('\\') && n + 1 < lines.length) command = command.slice(0, -1) + ' ' + lines[++n]
    command = command.trim()
    if (!command || command.startsWith('#') || IGNORED.test(command)) continue
    commands.push({ line, text: command })
  }
  return commands
}
