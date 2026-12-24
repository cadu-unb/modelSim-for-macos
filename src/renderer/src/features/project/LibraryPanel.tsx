/**
 * "Library" tab of the side panel: the design units of the `work` library as a tree (entities
 * with their architectures, and packages). It is derived from the scan of the project files and
 * from their compile status; it does not read GHDL's library files.
 */
import type { ProjectFile } from '@shared/project'
import { STATUS_ICON, type FileStatus } from './ProjectPanel'

interface Props {
  files: ProjectFile[]
  /** compile status by file path; a file not in the map was not compiled */
  status: Record<string, FileStatus>
  /** name of the current top entity */
  top: string
  onTop: (entity: string) => void
  onOpen: (path: string) => void
}

type UnitKind = 'entity' | 'architecture' | 'package'

const STATUS_LABEL: Record<FileStatus, string> = { ok: 'Compiled', warning: 'Compiled with warnings', error: 'Compile error', stale: 'Changed since compiled', none: 'Not compiled' }
const BADGE: Record<UnitKind, string> = { entity: 'ENT', architecture: 'ARCH', package: 'PKG' }

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name)

/** Draw the `work` tree: double-click on an entity makes it the top; on an architecture or package, opens its file. */
export default function LibraryPanel({ files, status, top, onTop, onOpen }: Props) {
  const entities = files.flatMap((f) => f.entities.map((e) => ({ name: e.name, path: f.path }))).sort(byName)
  const architectures = files.flatMap((f) => f.architectures.map((a) => ({ ...a, path: f.path }))).sort(byName)
  const packages = files.flatMap((f) => f.packages.map((name) => ({ name, path: f.path }))).sort(byName)
  const known = new Set(entities.map((e) => e.name))
  // an architecture of an entity that no project file declares still belongs to the library
  const orphans = architectures.filter((a) => !known.has(a.entity))

  const unit = (kind: UnitKind, key: string, label: string, path: string, level: number, onDoubleClick: () => void, hint: string) => {
    const st = status[path] ?? 'none'
    return (
      <div
        key={key}
        className={`lib-item ${kind}` + (kind === 'entity' && label === top ? ' sel' : '')}
        style={{ paddingLeft: 10 + level * 14 }}
        onDoubleClick={onDoubleClick}
        title={`${hint}\n${path}`}
      >
        <span className={'badge ' + kind}>{BADGE[kind]}</span>
        <span className="fname">{label}</span>
        <span className={'st ' + st} title={STATUS_LABEL[st]}>{STATUS_ICON[st]}</span>
      </div>
    )
  }
  const architecture = (a: (typeof architectures)[number], label: string, level: number) =>
    unit('architecture', `a:${a.entity}/${a.name}:${a.path}`, label, a.path, level, () => onOpen(a.path), 'Double-click to open the file')

  return (
    <div className="library">
      <div className="lib-root">work</div>
      {entities.length + orphans.length + packages.length === 0 && <div className="dim pad">No design units in the project files.</div>}
      {entities.map((e) => [
        unit('entity', `e:${e.name}:${e.path}`, e.name, e.path, 1, () => onTop(e.name), 'Double-click to set as top'),
        ...architectures.filter((a) => a.entity === e.name).map((a) => architecture(a, a.name, 2))
      ])}
      {orphans.map((a) => architecture(a, `${a.entity}(${a.name})`, 1))}
      {packages.map((p) => unit('package', `p:${p.name}:${p.path}`, p.name, p.path, 1, () => onOpen(p.path), 'Double-click to open the file'))}
    </div>
  )
}
