import { Segmented, Switch, THEME } from './ui'

export interface SlideshowConfig {
  fixedSec:   number
  order:      'shuffle' | 'alpha'
  subfolders: boolean
}

export const DEFAULT_SLIDESHOW_CONFIG: SlideshowConfig = {
  fixedSec:   5,
  order:      'alpha',
  subfolders: true,
}

interface Props {
  config:        SlideshowConfig
  onChange:      (c: SlideshowConfig) => void
  hasPhotos:     boolean
  showSubfolders?: boolean
}

const ORDER_OPTIONS = [
  { value: 'alpha',   label: 'Alphabetic' },
  { value: 'shuffle', label: 'Shuffle' },
] as const

const rowLabel: React.CSSProperties = { flex: 1, color: THEME.muted }

export function SlideshowConfigPanel({ config, onChange, hasPhotos, showSubfolders = true }: Props) {
  function set(patch: Partial<SlideshowConfig>) {
    onChange({ ...config, ...patch })
  }

  return (
    <>
      {/* Advance interval */}
      <div className="pd-row">
        <label htmlFor="pd-slide-interval" style={rowLabel}>Next photo every</label>
        <input
          id="pd-slide-interval"
          type="number" min={1} max={3600} value={config.fixedSec}
          onChange={e => set({ fixedSec: Math.max(1, Number(e.target.value)) })}
          className="pd-input"
        />
        <span style={{ color: THEME.muted, fontSize: 12, width: 12 }}>s</span>
      </div>

      {/* Photo order */}
      <div className="pd-row">
        <span style={rowLabel}>Order</span>
        <div style={{ width: 190 }}>
          <Segmented label="Photo order" value={config.order} options={ORDER_OPTIONS} onChange={order => set({ order })} raised />
        </div>
      </div>

      {/* Subfolders — only meaningful for local file system */}
      {showSubfolders && (
        <label className="pd-row" style={{ cursor: 'pointer' }}>
          <span style={rowLabel}>Include subfolders</span>
          <Switch checked={config.subfolders} onChange={e => set({ subfolders: e.target.checked })} />
        </label>
      )}

      {!hasPhotos && (
        <div className="pd-row" style={{ color: THEME.faint, fontSize: 12 }}>
          Select a folder above to start the slideshow.
        </div>
      )}
    </>
  )
}
