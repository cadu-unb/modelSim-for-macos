/**
 * Initial size of the application window. Pure arithmetic: it does not read the displays
 * itself, the caller passes their work areas.
 */

export interface Size {
  width: number
  height: number
}

/** Share of the smallest work area the window may take when it first opens. */
const MAX_SHARE = 0.9

/**
 * Fit the desired window size to the connected displays.
 *
 * Width and height are capped at 90% of the smallest work area, so the window fits whichever
 * display it opens on, and are kept at `minimum` or above whenever that display is at least as
 * large as `minimum`. Without work areas the desired size is returned as is.
 *
 * @param desired size wanted on a large enough display, in pixels
 * @param workAreas usable area of each connected display (`Display.workAreaSize`)
 * @param minimum smallest size the window accepts (`minWidth` / `minHeight`)
 */
export function initialWindowSize(desired: Size, workAreas: Size[], minimum: Size): Size {
  if (!workAreas.length) return { ...desired }
  const fit = (want: number, min: number, available: number) =>
    Math.max(Math.min(want, Math.floor(available * MAX_SHARE)), Math.min(min, available))
  return {
    width: fit(desired.width, minimum.width, Math.min(...workAreas.map((a) => a.width))),
    height: fit(desired.height, minimum.height, Math.min(...workAreas.map((a) => a.height)))
  }
}
