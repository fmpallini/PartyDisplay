import { useDisplayWindow } from '../hooks/useDisplayWindow'
import { invoke } from '@tauri-apps/api/core'
import { message } from '@tauri-apps/plugin-dialog'
import { Icon, Switch, THEME } from './ui'

const MIRACAST_TIP = 'Tip for Miracast audio:\n\nIf the sound doesn\'t automatically play on your TV after connecting, click the Speaker icon in your Windows taskbar (bottom right) and select your TV as the output device.\n\nThe visualizer will automatically switch to the new audio output!'
const CHROMECAST_TIP = 'To cast to a Chromecast device:\n\n1. Open Google Chrome or Microsoft Edge.\n2. Click the 3-dots menu (⋮) in the top right.\n3. Select "Cast..." (or "Save and share > Cast").\n4. Click the "Sources" dropdown and select "Cast screen".\n5. Choose your Chromecast device from the list.\n\nYour entire screen (including the Party Display window) will now be mirrored to your TV!'

export function DisplayWindowControls() {
  const {
    monitors, isOpen,
    selectedMonitor, selectMonitor,
    fullscreen, setFullscreen,
    openWindow, closeWindow, error,
  } = useDisplayWindow()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>

      {/* Monitor + fullscreen row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {monitors.length > 1 ? (
          <label style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, height: 36, padding: '0 10px', background: '#1A1D21', borderRadius: 10, color: THEME.muted }}>
            <Icon name="monitor" size={16} />
            <select
              aria-label="Monitor"
              value={selectedMonitor ?? ''}
              onChange={e => selectMonitor(e.target.value)}
              style={{ flex: 1, minWidth: 0, background: 'transparent', border: 0, color: THEME.text, fontSize: 12, outline: 'none', cursor: 'pointer' }}
            >
              {monitors.map(m => (
                <option key={m.name} value={m.name}>
                  {m.name}{m.is_primary ? ' (primary)' : ''} — {m.width}×{m.height}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span style={{ flex: 1 }} />
        )}
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', color: THEME.muted, fontSize: 12 }}>
          Fullscreen
          <Switch checked={fullscreen} onChange={e => setFullscreen(e.target.checked)} />
        </label>
      </div>

      {/* Open / Close + casting */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {!isOpen ? (
          <button onClick={() => openWindow()} className="pd-btn primary tall" style={{ flex: 1 }}>
            Open Display
          </button>
        ) : (
          <button onClick={closeWindow} className="pd-btn tall" style={{ flex: 1 }}>
            Close Display
          </button>
        )}
        <button
          onClick={() => {
            message(MIRACAST_TIP, { title: 'Cast to TV Tips', kind: 'info' })
              .then(() => invoke('trigger_cast_flyout'))
              .catch(console.error)
          }}
          className="pd-icon-btn filled"
          aria-label="Cast to TV"
          title="Cast to TV — opens the Windows Cast menu (Win+K) to connect to a Miracast display (Roku, Fire Stick, Smart TVs)"
        >
          <Icon name="cast" size={16} />
        </button>
        <button
          onClick={() => {
            message(CHROMECAST_TIP, { title: 'Chromecast Instructions', kind: 'info' }).catch(console.error)
          }}
          className="pd-icon-btn filled"
          aria-label="Chromecast"
          title="Chromecast — show instructions for casting to a Chromecast device"
        >
          <Icon name="chromecast" size={16} />
        </button>
      </div>

      {/* Status hints */}
      {monitors.length === 0 && <p style={hint}>Detecting monitors…</p>}
      {error && <p style={{ ...hint, color: THEME.danger }}>{error}</p>}
    </div>
  )
}

const hint: React.CSSProperties = {
  margin: 0, fontSize: 11, color: THEME.faint,
}
