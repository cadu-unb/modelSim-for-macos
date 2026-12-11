/**
 * The interface's icons: inline SVG, 16 px, drawn with the current text color. Inline because the
 * page's content security policy allows no external resource and emoji depend on the installed
 * fonts. Lives in ui/, a neutral folder, so that both the shell (app/) and the features import it
 * directly; it holds drawings only, no behavior.
 */
import type { ReactNode } from 'react'

/** Build an icon component from the SVG shapes drawn on a 16×16 grid. */
function icon(shapes: ReactNode) {
  return function Icon() {
    return (
      <svg
        className="icon"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {shapes}
      </svg>
    )
  }
}

/** Open folder: open a project folder. */
export const FolderOpenIcon = icon(<path d="M1.5 12.5v-9h4l1.5 2h6v2 M1.5 12.5l2-5h11l-2 5z" />)

/** Sheet of paper: an existing file. */
export const FileIcon = icon(<path d="M4 1.5h5l3 3v10h-8z M9 1.5v3h3" />)

/** Sheet of paper with a plus sign: create a file. */
export const FileNewIcon = icon(<path d="M4 1.5h5l3 3v10h-8z M9 1.5v3h3 M8 7.5v4 M6 9.5h4" />)

/** Floppy disk: save. */
export const SaveIcon = icon(<path d="M2.5 2.5h9l2 2v9h-11z M5 2.5v3.5h5v-3.5 M5 13.5v-4h6v4" />)

/** Gear: compile. */
export const CompileIcon = icon(
  <>
    <circle cx="8" cy="8" r="3.2" />
    <path d="M8 1.5v2 M8 12.5v2 M1.5 8h2 M12.5 8h2 M3.4 3.4l1.4 1.4 M11.2 11.2l1.4 1.4 M3.4 12.6l1.4-1.4 M11.2 4.8l1.4-1.4" />
  </>
)

/** Triangle pointing right: run one step. */
export const RunIcon = icon(<path d="M4.5 3l8 5-8 5z" />)

/** Two triangles pointing right: run to the end. */
export const RunAllIcon = icon(<path d="M2.5 3.5l5.5 4.5-5.5 4.5z M8.5 3.5l5.5 4.5-5.5 4.5z" />)

/** Square: stop the running simulation. */
export const StopIcon = icon(<path d="M4 4h8v8h-8z" />)

/** Bar and triangle pointing left: restart the simulation from time zero. */
export const RestartIcon = icon(<path d="M3 3v10 M13 3.5l-7 4.5 7 4.5z" />)

/** Square wave: the waveform. */
export const WaveIcon = icon(<path d="M1.5 11.5h3v-7h3.5v7h3.5v-7h3" />)

/** Plus sign: add or zoom in. */
export const PlusIcon = icon(<path d="M8 3.5v9 M3.5 8h9" />)

/** Minus sign: zoom out. */
export const MinusIcon = icon(<path d="M3.5 8h9" />)

/** Arrows to opposite corners: fit everything in view. */
export const FitIcon = icon(<path d="M2.5 6v-3.5h3.5 M13.5 10v3.5h-3.5 M2.5 2.5l4 4 M13.5 13.5l-4-4" />)

/** Two vertical lines with an arrow between them: the span between the cursors. */
export const CursorsIcon = icon(<path d="M3 2.5v11 M13 2.5v11 M5.5 8h5 M7 6.5l-1.5 1.5 1.5 1.5 M9 6.5l1.5 1.5-1.5 1.5" />)

/** Bulleted list: a list of objects. */
export const ListIcon = icon(<path d="M5.5 4h8 M5.5 8h8 M5.5 12h8 M2.5 4h.01 M2.5 8h.01 M2.5 12h.01" />)

/** Circular arrow: refresh. */
export const RefreshIcon = icon(<path d="M13 8a5 5 0 1 1-1.5-3.5 M12 2v3h-3" />)

/** Diagonal cross: close. */
export const CloseIcon = icon(<path d="M4 4l8 8 M12 4l-8 8" />)

/** Low horizontal line: minimize the window. */
export const MinimizeIcon = icon(<path d="M3.5 11.5h9" />)

/** Square outline: maximize the window. */
export const MaximizeIcon = icon(<path d="M3.5 3.5h9v9h-9z" />)

/** Two overlapping squares: restore a maximized window. */
export const RestoreIcon = icon(<path d="M3.5 5.5h7v7h-7z M5.5 5.5v-2h7v7h-2" />)
