import { useState, useEffect } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { getVersion } from '@tauri-apps/api/app'
import { open } from '@tauri-apps/plugin-shell'
import { HOTKEYS } from '../lib/hotkeys'
import { Hint, Icon, Kbd, SectionLabel, THEME } from './ui'

interface Props {
  onClose: () => void
}

const GITHUB_URL = 'https://github.com/fmpallini/PartyDisplay'

const CREDITS = [
  { name: 'Tauri v2',                  url: 'https://tauri.app',                        role: 'Desktop app framework (Rust + WebView2)' },
  { name: 'Spotify Web Playback SDK',  url: 'https://developer.spotify.com/documentation/web-playback-sdk', role: 'Spotify Connect device + playback' },
  { name: 'Spotify Web API',           url: 'https://developer.spotify.com/documentation/web-api', role: 'Playback state, volume, device info' },
  { name: 'LRCLIB',                    url: 'https://lrclib.net',                       role: 'Free synchronized lyrics API' },
  { name: 'Open-Meteo',                url: 'https://open-meteo.com',                   role: 'Free weather forecast API' },
  { name: 'ip-api.com',                 url: 'https://ip-api.com',                       role: 'IP-based location for weather auto-detect' },
  { name: 'cpal',                      url: 'https://github.com/RustAudio/cpal',        role: 'Cross-platform audio I/O (WASAPI loopback)' },
  { name: 'Butterchurn',               url: 'https://github.com/jberg/butterchurn',     role: 'MilkDrop-style WebGL visualizer' },
  { name: 'rupnp',                     url: 'https://github.com/jakobhellermann/rupnp', role: 'UPnP/DLNA device discovery and browsing' },
  { name: 'notify',                    url: 'https://github.com/notify-rs/notify',      role: 'File system watcher for photo folder' },
  { name: 'keyring',                   url: 'https://github.com/hwchen/keyring-rs',     role: 'Secure token storage (Windows Credential Store)' },
  { name: 'music-metadata',            url: 'https://github.com/borewit/music-metadata', role: 'Embedded audio tag parsing (ID3, FLAC, M4A…)' },
  { name: 'React',                     url: 'https://react.dev',                        role: 'UI framework' },
  { name: 'TypeScript',                url: 'https://www.typescriptlang.org',           role: 'Typed JavaScript' },
  { name: 'Vite',                      url: 'https://vitejs.dev',                       role: 'Frontend build tool' },
]

const code: React.CSSProperties = {
  background: THEME.raised, borderRadius: 4, padding: '1px 5px', fontSize: 11,
  fontFamily: 'ui-monospace, Consolas, monospace', color: THEME.text,
}

function openUrl(url: string) {
  open(url).catch(console.error)
}

export function HelpPanel({ onClose }: Props) {
  const [creditsOpen, setCreditsOpen] = useState(false)
  const [version, setVersion] = useState('')

  useEffect(() => { getVersion().then(setVersion).catch(() => {}) }, [])

  // Esc closes the panel (F1 toggles it via the control window's hotkeys)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleReset() {
    const ok = window.confirm(
      'Reset all settings and credentials?\n\nThis will clear all saved settings and Spotify tokens, then exit the app. Reopen it manually afterwards.'
    )
    if (!ok) return

    localStorage.clear()
    await invoke('clear_tokens').catch(console.error)
    await invoke('clear_client_id').catch(console.error)
    await invoke('clear_webview_data').catch(console.error)
    await invoke('exit_app').catch(console.error)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Help and about"
      className="pd-root"
      style={{ position: 'fixed', inset: 0, zIndex: 100, background: THEME.bg, display: 'flex', flexDirection: 'column' }}
    >
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 10px 10px 16px', flexShrink: 0 }}>
        <div style={{ width: 24, height: 24, borderRadius: 7, background: THEME.accent, color: '#06140B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="pulse" size={14} strokeWidth={2.5} />
        </div>
        <span style={{ fontSize: 15, fontWeight: 600 }}>Help &amp; about</span>
        <span style={{ flex: 1 }} />
        <button className="pd-icon-btn" onClick={onClose} title="Close (Esc)" aria-label="Close">
          <Icon name="close" />
        </button>
      </header>

      <div className="pd-scroll" style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '6px 12px 20px' }}>

          {/* ── About ──────────────────────────────────────────────────── */}
          <section className="pd-group" aria-label="About">
            <div className="pd-body" style={{ gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: THEME.accent }}>Party Display</span>
                {version && <span style={{ fontSize: 12, color: THEME.faint }}>v{version}</span>}
              </div>
              <p style={{ margin: 0, color: THEME.muted, lineHeight: 1.5 }}>
                Turns a spare monitor into a music-aware photo slideshow with a MilkDrop-style visualizer, synced with your music.
              </p>
              <Hint>
                100 visualizer presets come bundled. Add more by placing MilkDrop-compatible <code style={code}>.json</code> preset files in the <code style={code}>presets\</code> folder next to the executable.
              </Hint>
            </div>
            <button className="pd-row" onClick={() => openUrl(GITHUB_URL)}
              style={{ width: '100%', background: 'none', border: 0, borderTop: `1px solid ${THEME.raised}`, color: THEME.text, font: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
              <Icon name="external" size={16} style={{ color: THEME.muted }} />
              <span style={{ flex: 1 }}>github.com/fmpallini/PartyDisplay</span>
              <Icon name="chevronR" size={16} style={{ color: THEME.faint }} />
            </button>
          </section>

          {/* ── Hotkeys ────────────────────────────────────────────────── */}
          <SectionLabel>Hotkeys</SectionLabel>
          <section className="pd-group" aria-label="Hotkeys">
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                {HOTKEYS.map(({ key, action }, i) => (
                  <tr key={key} style={i > 0 ? { borderTop: `1px solid ${THEME.raised}` } : undefined}>
                    <td style={{ padding: '8px 12px 8px 14px', whiteSpace: 'nowrap', width: 1 }}><Kbd>{key}</Kbd></td>
                    <td style={{ padding: '8px 14px 8px 0', color: THEME.muted }}>{action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* ── Troubleshooting ────────────────────────────────────────── */}
          <SectionLabel>Troubleshooting</SectionLabel>
          <section className="pd-group" aria-label="Troubleshooting">
            <div className="pd-row">
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>Reset everything</div>
                <div style={{ fontSize: 12, color: THEME.muted, marginTop: 2, lineHeight: 1.4 }}>
                  Clears all saved settings and Spotify credentials, then exits. Reopen the app afterwards.
                </div>
              </div>
              <button className="pd-btn danger" onClick={handleReset}>Reset</button>
            </div>
          </section>

          {/* ── Credits ────────────────────────────────────────────────── */}
          <section className="pd-group" aria-label="Built with">
            <button className="pd-row" onClick={() => setCreditsOpen(o => !o)} aria-expanded={creditsOpen}
              style={{ width: '100%', background: 'none', border: 0, color: THEME.text, font: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
              <span style={{ flex: 1, fontWeight: 600 }}>Built with</span>
              <span style={{ fontSize: 12, color: THEME.faint }}>{CREDITS.length} projects</span>
              <Icon name="chevronR" size={16} style={{ color: THEME.faint, transition: 'transform .2s', transform: creditsOpen ? 'rotate(90deg)' : 'none' }} />
            </button>
            {creditsOpen && CREDITS.map(({ name, url, role }) => (
              <button key={name} className="pd-row" onClick={() => openUrl(url)}
                style={{ width: '100%', background: 'none', border: 0, borderTop: `1px solid ${THEME.raised}`, font: 'inherit', textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                <span style={{ color: THEME.accent, fontWeight: 600 }}>{name}</span>
                <span style={{ fontSize: 12, color: THEME.muted }}>{role}</span>
              </button>
            ))}
          </section>

        </div>
      </div>
    </div>
  )
}
