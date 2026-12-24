/** Small modal of File → Export Wave Image…: asks for the background of the image. Does not compose or save anything. */
import { useState } from 'react'
import { IMAGE_BACKGROUNDS, type ImageBackground } from '../features/waveform/exportImage'

interface Props {
  /** called with the chosen background, after the dialog has closed */
  onExport: (background: ImageBackground) => void
  onClose: () => void
}

const LABELS: Record<ImageBackground, string> = {
  dark: 'Dark (black background)',
  light: 'Light (white background, for printing)'
}

export default function ExportImageDialog({ onExport, onClose }: Props) {
  const [background, setBackground] = useState<ImageBackground>(IMAGE_BACKGROUNDS[0])
  return (
    <div className="modal-back" onMouseDown={onClose}>
      <form
        className="modal export-image"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        onSubmit={(e) => {
          e.preventDefault()
          onClose()
          onExport(background)
        }}
      >
        <div>Export wave image (PNG): background</div>
        <div className="modal-choices">
          {IMAGE_BACKGROUNDS.map((b, i) => (
            <label key={b}>
              <input type="radio" name="background" value={b} checked={background === b} autoFocus={i === 0} onChange={() => setBackground(b)} />
              {LABELS[b]}
            </label>
          ))}
        </div>
        <div className="modal-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary">
            Export…
          </button>
        </div>
      </form>
    </div>
  )
}
