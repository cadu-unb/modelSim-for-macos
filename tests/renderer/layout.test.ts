import { describe, it, expect } from 'vitest'
import {
  LAYOUT_STORAGE_KEY,
  loadLayout,
  MAX_REGION_FRACTION,
  MIN_REGION_SIZE,
  movePanel,
  panelsIn,
  parseLayout,
  reorderPanel,
  resetLayout,
  resizeRegion,
  saveLayout,
  togglePanel
} from '../../src/renderer/src/ui/layout'

/** A `localStorage` stand-in holding only the arrangement key. */
const storageWith = (text: string | null) => {
  const data = new Map<string, string>()
  if (text !== null) data.set(LAYOUT_STORAGE_KEY, text)
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
}

describe('resetLayout', () => {
  it('puts project on the left, objects on the right and transcript below, all shown', () => {
    const l = resetLayout()
    expect(panelsIn(l, 'left')).toEqual(['project'])
    expect(panelsIn(l, 'right')).toEqual(['objects'])
    expect(panelsIn(l, 'bottom')).toEqual(['transcript'])
  })
})

describe('movePanel', () => {
  it('changes the region and puts the panel after the ones already there', () => {
    const l = movePanel(resetLayout(), 'transcript', 'right')
    expect(l.panels.transcript.region).toBe('right')
    expect(panelsIn(l, 'right')).toEqual(['objects', 'transcript'])
    expect(panelsIn(l, 'bottom')).toEqual([])
  })

  it('keeps putting the moved panel last, whatever the order it came in', () => {
    let l = movePanel(resetLayout(), 'transcript', 'right')
    l = movePanel(l, 'project', 'right')
    expect(panelsIn(l, 'right')).toEqual(['objects', 'transcript', 'project'])
    // the same region: the panel goes to the end
    l = movePanel(l, 'objects', 'right')
    expect(panelsIn(l, 'right')).toEqual(['transcript', 'project', 'objects'])
  })

  it('does not change the arrangement it was given', () => {
    const before = resetLayout()
    movePanel(before, 'transcript', 'left')
    expect(before).toEqual(resetLayout())
  })
})

describe('reorderPanel', () => {
  /** the three panels on the right, in the order objects, transcript, project */
  const allRight = () => movePanel(movePanel(resetLayout(), 'transcript', 'right'), 'project', 'right')

  it('puts the panel at the asked position and keeps the others in order', () => {
    expect(panelsIn(reorderPanel(allRight(), 'project', 'right', 0), 'right')).toEqual(['project', 'objects', 'transcript'])
    expect(panelsIn(reorderPanel(allRight(), 'project', 'right', 1), 'right')).toEqual(['objects', 'project', 'transcript'])
    expect(panelsIn(reorderPanel(allRight(), 'objects', 'right', 1), 'right')).toEqual(['transcript', 'objects', 'project'])
    expect(panelsIn(reorderPanel(allRight(), 'objects', 'right', 2), 'right')).toEqual(['transcript', 'project', 'objects'])
  })

  it('brings a panel from another region to the asked position', () => {
    const l = reorderPanel(resetLayout(), 'transcript', 'right', 0)
    expect(l.panels.transcript.region).toBe('right')
    expect(panelsIn(l, 'right')).toEqual(['transcript', 'objects'])
    expect(panelsIn(l, 'bottom')).toEqual([])
    expect(panelsIn(l, 'left')).toEqual(['project'])
  })

  it('puts the panel last for a position past the end and first for a negative one', () => {
    expect(panelsIn(reorderPanel(allRight(), 'objects', 'right', 99), 'right')).toEqual(['transcript', 'project', 'objects'])
    expect(panelsIn(reorderPanel(allRight(), 'project', 'right', -1), 'right')).toEqual(['project', 'objects', 'transcript'])
  })

  it('counts only the shown panels and leaves a hidden one in its place', () => {
    // objects (hidden), transcript, project: position 0 is before transcript
    const l = reorderPanel(togglePanel(allRight(), 'objects'), 'project', 'right', 0)
    expect(panelsIn(l, 'right')).toEqual(['project', 'transcript'])
    expect(panelsIn(togglePanel(l, 'objects'), 'right')).toEqual(['objects', 'project', 'transcript'])
  })

  it('keeps visibility and sizes, and does not change the arrangement it was given', () => {
    const before = allRight()
    const l = reorderPanel(before, 'project', 'right', 0)
    expect(before).toEqual(allRight())
    expect(l.sizes).toEqual(before.sizes)
    expect(l.panels.project.visible).toBe(true)
  })
})

describe('togglePanel', () => {
  it('hides a shown panel and shows it again', () => {
    const hidden = togglePanel(resetLayout(), 'objects')
    expect(hidden.panels.objects.visible).toBe(false)
    expect(panelsIn(hidden, 'right')).toEqual([])
    const shown = togglePanel(hidden, 'objects')
    expect(shown.panels.objects.visible).toBe(true)
    expect(shown).toEqual(resetLayout())
  })
})

describe('resizeRegion', () => {
  it('sets a size inside the limits', () => {
    expect(resizeRegion(resetLayout(), 'left', 300, 1000).sizes.left).toBe(300)
  })

  it('respects the minimum', () => {
    expect(resizeRegion(resetLayout(), 'right', 10, 1000).sizes.right).toBe(MIN_REGION_SIZE)
    expect(MIN_REGION_SIZE).toBe(140)
  })

  it('respects the maximum of 70% of the window', () => {
    expect(resizeRegion(resetLayout(), 'bottom', 5000, 1000).sizes.bottom).toBe(700)
    expect(MAX_REGION_FRACTION).toBe(0.7)
  })

  it('leaves the other regions alone', () => {
    const l = resizeRegion(resetLayout(), 'left', 300, 1000)
    expect(l.sizes.right).toBe(resetLayout().sizes.right)
    expect(l.sizes.bottom).toBe(resetLayout().sizes.bottom)
  })
})

describe('loadLayout and saveLayout', () => {
  it('uses the key vhdlsim.layout.v1', () => {
    expect(LAYOUT_STORAGE_KEY).toBe('vhdlsim.layout.v1')
  })

  it('reads back what was saved', () => {
    const storage = storageWith(null)
    const l = togglePanel(movePanel(resizeRegion(resetLayout(), 'left', 333, 2000), 'transcript', 'right'), 'objects')
    saveLayout(l, storage)
    expect(loadLayout(storage)).toEqual(l)
  })

  it('gives the default arrangement when nothing is saved', () => {
    expect(loadLayout(storageWith(null))).toEqual(resetLayout())
  })

  it('gives the default arrangement for invalid text', () => {
    const valid = resetLayout()
    const invalid = [
      'not json',
      '',
      'null',
      '42',
      '{}',
      JSON.stringify({ panels: valid.panels }),
      JSON.stringify({ ...valid, panels: { ...valid.panels, objects: { region: 'top', visible: true, order: 0 } } }),
      JSON.stringify({ ...valid, panels: { ...valid.panels, objects: { region: 'right', visible: 'yes', order: 0 } } }),
      JSON.stringify({ ...valid, panels: { project: valid.panels.project } }),
      JSON.stringify({ ...valid, sizes: { ...valid.sizes, left: 'wide' } }),
      JSON.stringify({ ...valid, sizes: { ...valid.sizes, bottom: 5 } })
    ]
    for (const text of invalid) {
      expect(loadLayout(storageWith(text)), text).toEqual(valid)
      expect(parseLayout(text), text).toEqual(valid)
    }
  })
})
