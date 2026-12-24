/**
 * Title bar: application name, open project folder and, when the window has no system frame,
 * the menu bar and the minimize / maximize / close buttons. The rest of the bar drags the window.
 */
import { useEffect, useState } from 'react'
import type { WindowInfo } from '@shared/contract'
import type { MenuEntry } from '@shared/menu'
import { api } from '../services/api'
import { CloseIcon, MaximizeIcon, MinimizeIcon, RestoreIcon } from '../ui/icons'
import MenuBar from './MenuBar'

interface Props {
  /** null until the main process has described the window */
  info: WindowInfo | null
  /** absolute path of the open project, or null */
  projectDir: string | null
  isMenuItemDisabled: (item: MenuEntry) => boolean
  /** true for a menu item drawn with a mark */
  isMenuItemChecked: (item: MenuEntry) => boolean
  /** runs a menu item chosen in the menu bar */
  onMenuItem: (item: MenuEntry) => void
}

/** Render the title bar; the menu bar and the window buttons appear only when `info.customFrame` is true. */
export default function TitleBar({ info, projectDir, isMenuItemDisabled, isMenuItemChecked, onMenuItem }: Props) {
  const customFrame = !!info?.customFrame
  const [maximized, setMaximized] = useState(false)

  useEffect(() => setMaximized(!!info?.maximized), [info])
  useEffect(() => api.onWindowState(setMaximized), [])

  const toggleMaximize = () => void api.appCommand('toggle-maximize')
  const folder = projectDir?.split('/').filter(Boolean).pop()

  return (
    <div className="titlebar" onDoubleClick={customFrame ? toggleMaximize : undefined}>
      <span>VHDL Sim</span>
      {info && customFrame && <MenuBar platform={info.platform} isDisabled={isMenuItemDisabled} isChecked={isMenuItemChecked} onItem={onMenuItem} />}
      {folder && <span className="project">{folder}</span>}
      <span className="spacer" />
      {customFrame && (
        <>
          <button className="win-btn" title="Minimize" onClick={() => void api.appCommand('minimize')} onDoubleClick={(e) => e.stopPropagation()}>
            <MinimizeIcon />
          </button>
          <button className="win-btn" title={maximized ? 'Restore' : 'Maximize'} onClick={toggleMaximize} onDoubleClick={(e) => e.stopPropagation()}>
            {maximized ? <RestoreIcon /> : <MaximizeIcon />}
          </button>
          <button className="win-btn close" title="Close" onClick={() => void api.appCommand('close')} onDoubleClick={(e) => e.stopPropagation()}>
            <CloseIcon />
          </button>
        </>
      )}
    </div>
  )
}
