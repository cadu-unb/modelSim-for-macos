/**
 * In-memory record of what was last elaborated in each work directory, so `simulate` can skip
 * the elaboration when nothing changed. Nothing is persisted: a new app session elaborates again.
 */

/** Compile stamp of each work directory; a directory never compiled in this session has stamp 0. */
const compileStamps = new Map<string, number>()
/** Key of the last successful elaboration of each work directory. */
const elaboratedKeys = new Map<string, string>()
// one counter for all directories, so a stamp is never handed out twice
let lastStamp = 0

/** Change the compile stamp of `wd`, invalidating every elaboration key made before. */
export function bumpCompile(wd: string): void {
  compileStamps.set(wd, ++lastStamp)
}

/**
 * Build the key that identifies one elaboration result: the compile stamp of `wd`, the elaborated
 * unit name, the architecture asked for (empty when GHDL chooses it) and the text of the generated
 * force testbench (empty when there is none).
 */
export function elaborationKey(wd: string, unit: string, wrapperSrc?: string, arch?: string): string {
  // NUL cannot appear in a unit name, so the parts never run into each other
  return [compileStamps.get(wd) ?? 0, unit, arch ?? '', wrapperSrc ?? ''].join('\0')
}

/** Tell whether `key` is the last elaboration recorded for `wd`. */
export function isElaborated(wd: string, key: string): boolean {
  return elaboratedKeys.get(wd) === key
}

/** Forget the elaboration recorded for `wd`: no key is elaborated there until the next `markElaborated`. */
export function clearElaborated(wd: string): void {
  elaboratedKeys.delete(wd)
}

/** Record `key` as the last successful elaboration of `wd`, replacing the previous one. */
export function markElaborated(wd: string, key: string): void {
  elaboratedKeys.set(wd, key)
}
