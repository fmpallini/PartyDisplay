import { open } from '@tauri-apps/plugin-dialog'
import { Icon, THEME } from './ui'

interface Props {
  folder:       string | null
  photoCount:   number
  onPick:       (folder: string) => void
  itemLabel?:   string   // default: 'photo'
  dialogTitle?: string   // default: 'Select photo folder'
}

export function FolderPicker({ folder, photoCount, onPick, itemLabel = 'photo', dialogTitle = 'Select photo folder' }: Props) {
  async function handleClick() {
    const selected = await open({ directory: true, multiple: false, title: dialogTitle })
    if (typeof selected === 'string' && selected) onPick(selected)
  }

  // Show only last 2 path segments so the path doesn't overflow
  const shortPath = folder
    ? folder.replace(/\\/g, '/').split('/').slice(-2).join('/')
    : null

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 36, height: 36, borderRadius: 10, background: THEME.raised, color: THEME.muted, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon name="folder" />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        {folder ? (
          <>
            <div title={folder} style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              …/{shortPath}
            </div>
            <div style={{ color: THEME.accent, fontSize: 12, marginTop: 2 }}>
              {photoCount} {itemLabel}{photoCount !== 1 ? 's' : ''}
            </div>
          </>
        ) : (
          <div style={{ color: THEME.muted }}>No folder selected</div>
        )}
      </div>
      <button onClick={handleClick} className={`pd-btn${folder ? '' : ' primary'}`}>
        {folder ? 'Change folder' : 'Select folder'}
      </button>
    </div>
  )
}
