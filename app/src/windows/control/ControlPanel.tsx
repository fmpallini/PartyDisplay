import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { safeBool, safeEnum, safeNum } from '../../lib/utils'
import { KEYS } from '../../lib/storage-keys'
import { invoke } from '@tauri-apps/api/core'
import { emit, listen } from '@tauri-apps/api/event'
import LoginButton from '../../components/LoginButton'
import NowPlaying from '../../components/NowPlaying'
import { FolderPicker } from '../../components/FolderPicker'
import { DisplayWindowControls } from '../../components/DisplayWindowControls'
import { PlayerControls } from '../../components/PlayerControls'
import { SlideshowConfigPanel, DEFAULT_SLIDESHOW_CONFIG } from '../../components/SlideshowConfigPanel'
import { DisplaySettingsPanel, readDisplaySettings, VISUALIZER_MODE_VALUES, VISUALIZER_PRESET_ORDER_VALUES, VISUALIZER_PRESET_CHANGE_VALUES } from '../../components/DisplaySettingsPanel'
import { HelpPanel } from '../../components/HelpPanel'
import { DlnaBrowser } from '../../components/DlnaBrowser'
import type { SlideshowConfig } from '../../components/SlideshowConfigPanel'
import type { DisplaySettings } from '../../components/DisplaySettingsPanel'
import type { VisualizerPresetOrder, DisplaySettingsSection } from '../../components/DisplaySettingsPanel'
import { ErrorBanner, Hint, Icon, Kbd, SectionLabel, Segmented, Switch, THEME } from '../../components/ui'
import type { IconName } from '../../components/ui'
import type { TrackInfo } from '../../lib/player-types'
import { useAuth } from '../../hooks/useAuth'
import { ClientIdSetup } from '../../components/ClientIdSetup'
import { useSpotifyPlayer } from '../../hooks/useSpotifyPlayer'
import { useLocalPlayer } from '../../hooks/useLocalPlayer'
import { useExternalPlayer } from '../../hooks/useExternalPlayer'
import type { PlaylistItem } from '../../hooks/useLocalPlayer'
import { useDlnaBrowser } from '../../hooks/useDlnaBrowser'
import { usePhotoLibrary } from '../../hooks/usePhotoLibrary'
import { useHotkeys } from '../../hooks/useHotkeys'
import { advancePhoto, clearPhotos } from '../../hooks/useDisplaySync'

// ── Layout constants ──────────────────────────────────────────────────────────

type Source = 'spotify' | 'local' | 'dlna' | 'external'

const TABS = ['music', 'photos', 'visuals', 'overlays', 'remote'] as const
type Tab = typeof TABS[number]
const TAB_META: Record<Tab, { label: string; icon: IconName }> = {
  music:    { label: 'Music',    icon: 'music'  },
  photos:   { label: 'Photos',   icon: 'image'  },
  visuals:  { label: 'Visuals',  icon: 'pulse'  },
  overlays: { label: 'Overlays', icon: 'layers' },
  remote:   { label: 'Remote',   icon: 'phone'  },
}

// External first: it is the default and works with any player.
const SOURCE_OPTIONS = [
  { value: 'external', label: 'External'    },
  { value: 'spotify',  label: 'Spotify'     },
  { value: 'local',    label: 'Local files' },
  { value: 'dlna',     label: 'DLNA'        },
] as const
const SOURCE_NAMES: Record<Source, string> = { spotify: 'Spotify', local: 'Local files', dlna: 'DLNA', external: 'External' }

const PHOTO_SOURCE_OPTIONS = [
  { value: 'local', label: 'Local folder' },
  { value: 'dlna',  label: 'DLNA server'  },
] as const

const MODE_OPTIONS   = VISUALIZER_MODE_VALUES.map(m => ({ value: m, label: m.charAt(0).toUpperCase() + m.slice(1) }))
const SIDE_OPTIONS   = [{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] as const
const ORDER_OPTIONS  = VISUALIZER_PRESET_ORDER_VALUES.map(o => ({ value: o, label: o === 'alpha' ? 'Alphabetic' : 'Shuffle' }))
const CHANGE_OPTIONS = VISUALIZER_PRESET_CHANGE_VALUES.map(c => ({ value: c, label: { manual: 'Manual', music: 'On music', timer: 'Timer' }[c] }))

const SLIDESHOW_SECTIONS: readonly DisplaySettingsSection[] = ['slideshow']
const OVERLAY_SECTIONS:   readonly DisplaySettingsSection[] = ['overlays']

const rowLabel: React.CSSProperties = { flex: 1, color: THEME.muted }

function StatusChip({ on, children }: { on: boolean; children: React.ReactNode }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600,
                   color: on ? THEME.accent : THEME.muted, background: on ? THEME.accentSoft : THEME.raised,
                   padding: '4px 9px', borderRadius: 999 }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: on ? THEME.accent : THEME.faint }} />
      {children}
    </span>
  )
}

/** One-line player shown while a settings tab is open. */
function MiniPlayer({ track, paused, sourceName, togglePlay, nextTrack, prevTrack }: {
  track: TrackInfo | null; paused: boolean; sourceName: string
  togglePlay: () => void; nextTrack: () => void; prevTrack: () => void
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      {track?.albumArt ? (
        <img src={track.albumArt} alt="" width={36} height={36} style={{ borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
      ) : (
        <div style={{ width: 36, height: 36, borderRadius: 8, background: '#24282E', color: THEME.faint, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon name="music" size={16} />
        </div>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{track?.name ?? 'No track'}</div>
        <div style={{ fontSize: 11, color: THEME.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {track?.artists ? `${track.artists} · ${sourceName}` : sourceName}
        </div>
      </div>
      <button className="pd-icon-btn" style={{ width: 32, color: THEME.text }} onClick={prevTrack} title="Previous"><Icon name="prev" size={16} /></button>
      <button onClick={togglePlay} title={paused ? 'Play' : 'Pause'}
        style={{ width: 36, height: 36, borderRadius: '50%', border: 0, background: THEME.text, color: THEME.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}>
        <Icon name={paused ? 'play' : 'pause'} size={14} />
      </button>
      <button className="pd-icon-btn" style={{ width: 32, color: THEME.text }} onClick={nextTrack} title="Next"><Icon name="next" size={16} /></button>
    </div>
  )
}

const DLNA_PROXY = 'http://127.0.0.1:29341'
const toDlnaProxy = (url: string) => `${DLNA_PROXY}/${url.replace(/^https?:\/\//, '')}`

// ── Source sub-components ─────────────────────────────────────────────────────

function SpotifySource({ authenticated, loading, hasTrack, onLogin, onLogout }: {
  authenticated: boolean; loading: boolean; hasTrack: boolean
  onLogin: () => void; onLogout: () => void
}) {
  return (
    <section className="pd-group" aria-label="Spotify">
      <div className="pd-row">
        <div style={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: authenticated ? THEME.accentSoft : THEME.raised, color: authenticated ? THEME.accent : THEME.muted }}>
          <Icon name={authenticated ? 'check' : 'music'} strokeWidth={authenticated ? 2.5 : 2} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600 }}>{authenticated ? 'Connected to Spotify' : 'Spotify not connected'}</div>
          <div style={{ fontSize: 12, color: THEME.muted, marginTop: 2 }}>
            {authenticated ? (hasTrack ? 'Playing on Party Display' : 'Ready as a playback device') : 'Sign in to use Party Display as a Spotify device'}
          </div>
        </div>
        <LoginButton authenticated={authenticated} loading={loading} onLogin={onLogin} onLogout={onLogout} />
      </div>
      {authenticated && !hasTrack && (
        <div className="pd-body">
          <Hint>In your Spotify app, select <strong style={{ color: THEME.text, fontWeight: 600 }}>Party Display</strong> as the playing device.</Hint>
        </div>
      )}
    </section>
  )
}

function LocalFilesSource({ folder, trackCount, recursive, onFolderPick, onRecursiveChange }: {
  folder: string | null; trackCount: number; recursive: boolean
  onFolderPick: (f: string) => void; onRecursiveChange: (r: boolean) => void
}) {
  return (
    <section className="pd-group" aria-label="Local files">
      <div className="pd-row" style={{ display: 'block' }}>
        <FolderPicker
          folder={folder}
          photoCount={trackCount}
          onPick={onFolderPick}
          itemLabel="track"
          dialogTitle="Select audio folder"
        />
      </div>
      <label className="pd-row" style={{ cursor: 'pointer' }}>
        <span style={rowLabel}>Include subfolders</span>
        <Switch checked={recursive} onChange={e => onRecursiveChange(e.target.checked)} />
      </label>
      {!folder && <div className="pd-row" style={{ color: THEME.faint, fontSize: 12 }}>Pick a folder to start playing.</div>}
      {folder && trackCount === 0 && <div className="pd-row" style={{ color: THEME.faint, fontSize: 12 }}>No audio files found in this folder.</div>}
    </section>
  )
}

function ExternalSource({ track }: { track: TrackInfo | null }) {
  const from = track?.source
  return (
    <section className="pd-group" aria-label="External audio">
      <div className="pd-row">
        <div style={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: track ? THEME.accentSoft : THEME.raised, color: track ? THEME.accent : THEME.muted }}>
          <Icon name={track ? 'check' : 'music'} strokeWidth={track ? 2.5 : 2} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600 }}>{track ? 'Capture working' : 'Waiting for music'}</div>
          <div style={{ fontSize: 12, color: THEME.muted, marginTop: 2 }}>
            {track ? (from ? `Playing from ${from}` : 'Track info received') : 'Nothing is playing on this PC yet'}
          </div>
        </div>
      </div>
      <div className="pd-body">
        {!track && (
          <p style={{ margin: 0, color: THEME.text }}>
            Start music in any player installed on this PC, or open Spotify, YouTube or another music site in your browser. Party Display picks it up automatically.
          </p>
        )}
        <Hint>
          Track info comes from the Windows media controls, which most players and browsers support. Position and length are reported by the player, so they can be off for a few seconds after a track changes, or missing for some sites. Playback hotkeys send system-wide media keys.
        </Hint>
      </div>
    </section>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function readSlideshowConfig(): SlideshowConfig {
  return {
    fixedSec:   safeNum(localStorage.getItem(KEYS.slideshowFixedSec), DEFAULT_SLIDESHOW_CONFIG.fixedSec),
    order:      safeEnum(localStorage.getItem(KEYS.slideshowOrder), ['shuffle', 'alpha'] as const, DEFAULT_SLIDESHOW_CONFIG.order),
    subfolders: safeBool(localStorage.getItem(KEYS.slideshowSubfolders), DEFAULT_SLIDESHOW_CONFIG.subfolders),
  }
}

// ── Main component ────────────────────────────────────────────────────────────

export default function ControlPanel() {
  const { authenticated, loading, accessToken, clientId, error: authError, login, logout, saveClientId } = useAuth()
  const [captureError, setCaptureError]       = useState<string | null>(null)
  const [config, setConfigState]              = useState<SlideshowConfig>(readSlideshowConfig)
  const [displaySettings, setDisplaySettings] = useState<DisplaySettings>(readDisplaySettings)
  const [slideshowPaused, setSlideshowPaused] = useState(false)
  const [tab, setTabState]                    = useState<Tab>(() => safeEnum(localStorage.getItem(KEYS.controlTab), TABS, 'music'))
  const [helpOpen, setHelpOpen]               = useState(false)
  const [presetNames, setPresetNames] = useState<string[]>([])

  const [source, setSource] = useState<Source>(
    () => safeEnum(localStorage.getItem(KEYS.audioSource), ['spotify', 'local', 'dlna', 'external'] as const, 'external')
  )

  function setTab(t: Tab) {
    setTabState(t)
    localStorage.setItem(KEYS.controlTab, t)
  }
  const [localFolder,    setLocalFolderState] = useState<string | null>(
    () => localStorage.getItem(KEYS.localAudioFolder)
  )
  const [localRecursive, setLocalRecursive] = useState<boolean>(
    () => safeBool(localStorage.getItem(KEYS.localAudioRecursive), true)
  )
  const [localPlaylist,  setLocalPlaylist]  = useState<PlaylistItem[]>([])

  const [remoteEnabled, setRemoteEnabled]   = useState(false)
  const [remoteStarting, setRemoteStarting] = useState(false)
  const [remoteInfo, setRemoteInfo]         = useState<{ ip: string; port: number } | null>(null)
  const [remoteError, setRemoteError]       = useState<string | null>(null)
  const [qrDataUrl, setQrDataUrl]           = useState<string | null>(null)
  const remoteEnabledRef = useRef(false)

  const spotifyPlayer = useSpotifyPlayer(authenticated ? accessToken : null)
  const localPlayer   = useLocalPlayer(localPlaylist, source === 'local', 'pd_local_player')

  const dlnaBrowserMusic = useDlnaBrowser('pd_dlna_music')

  const [photoSource, setPhotoSourceState] = useState<'local' | 'dlna'>(
    () => safeEnum(localStorage.getItem(KEYS.photoSource), ['local', 'dlna'] as const, 'local')
  )
  const dlnaBrowserPhotos = useDlnaBrowser('pd_dlna_photos')

  function setPhotoSource(s: 'local' | 'dlna') {
    setPhotoSourceState(s)
    localStorage.setItem(KEYS.photoSource, s)
  }
  // Memoized so useLocalPlayer's playlist-change effect doesn't fire every render
  const dlnaPlaylist = useMemo<PlaylistItem[]>(() => {
    const filtered = dlnaBrowserMusic.items.filter(item => item.mime.startsWith('audio/'))
    console.debug(`[ControlPanel] dlnaPlaylist memo — total items=${dlnaBrowserMusic.items.length} audio items=${filtered.length} source=${source}`)
    return filtered.map(item => ({
      path:               toDlnaProxy(item.url),
      title:              item.title,
      artist:             item.artist    ?? undefined,
      albumArt:           item.album_art ? toDlnaProxy(item.album_art) : undefined,
      durationMs:         item.duration_ms ?? undefined,
      metadataPrefetched: true,
    }))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dlnaBrowserMusic.items])
  const dlnaPlayer     = useLocalPlayer(dlnaPlaylist, source === 'dlna', 'pd_dlna_player')
  const externalPlayer = useExternalPlayer(source === 'external')

  const player        = source === 'spotify'  ? spotifyPlayer
                      : source === 'dlna'     ? dlnaPlayer
                      : source === 'external' ? externalPlayer
                      : localPlayer
  // External: name the app being captured (e.g. "Google Chrome") once it is known
  const sourceName    = player.track?.source || SOURCE_NAMES[source]
  const library = usePhotoLibrary({ order: config.order, recursive: config.subfolders })

  // Load preset names from the presets folder
  useEffect(() => {
    invoke<{ name: string; content: string }[]>('get_presets')
      .then(list => setPresetNames(list.map(p => p.name)))
      .catch(() => {})
  }, [])

  // Pre-initialize with the saved folder so app-startup restore doesn't trigger auto-switch.
  const autoSwitchedForFolderRef = useRef<string | null>(localStorage.getItem(KEYS.lastPhotoFolder))
  useEffect(() => {
    if (
      library.folder &&
      library.photos.length > 0 &&
      autoSwitchedForFolderRef.current !== library.folder
    ) {
      autoSwitchedForFolderRef.current = library.folder
      setDisplaySettings(s => ({ ...s, visualizerMode: 'photos' }))
    }
  }, [library.folder, library.photos.length])

  // Notify display window whenever slideshow pause state changes (skip initial mount)
  const slideshowMountedRef = useRef(false)
  useEffect(() => {
    if (!slideshowMountedRef.current) { slideshowMountedRef.current = true; return }
    emit('slideshow-state', { paused: slideshowPaused }).catch(() => {})
  }, [slideshowPaused])

  // Persist display settings to localStorage and propagate to display window
  // whenever they change — including via hotkeys, regardless of panel visibility.
  useEffect(() => {
    localStorage.setItem(KEYS.toastDurationMs,      String(displaySettings.toastDurationMs))
    localStorage.setItem(KEYS.songToastZoom,         String(displaySettings.songZoom))
    localStorage.setItem(KEYS.volumeToastZoom,       String(displaySettings.volumeZoom))
    localStorage.setItem(KEYS.transitionEffect,      displaySettings.transitionEffect)
    localStorage.setItem(KEYS.transitionDurationMs,  String(displaySettings.transitionDurationMs))
    localStorage.setItem(KEYS.imageFit,              displaySettings.imageFit)
    localStorage.setItem(KEYS.visualizerMode,           displaySettings.visualizerMode)
    localStorage.setItem(KEYS.visualizerSplitSide,      displaySettings.visualizerSplitSide)
    localStorage.setItem(KEYS.visualizerPresetIndex,    String(displaySettings.visualizerPresetIndex))
    localStorage.setItem(KEYS.visualizerPresetOrder,    displaySettings.visualizerPresetOrder)
    localStorage.setItem(KEYS.visualizerPresetChange,   displaySettings.visualizerPresetChange)
    localStorage.setItem(KEYS.visualizerPresetTimerMin, String(displaySettings.visualizerPresetTimerMin))
    localStorage.setItem(KEYS.batteryVisible,        String(displaySettings.batteryVisible))
    localStorage.setItem(KEYS.batterySize,           String(displaySettings.batterySize))
    localStorage.setItem(KEYS.batteryPosition,       displaySettings.batteryPosition)
    localStorage.setItem(KEYS.trackOverlayVisible,   String(displaySettings.trackOverlayVisible))
    localStorage.setItem(KEYS.trackFontSize,         String(displaySettings.trackFontSize))
    localStorage.setItem(KEYS.trackPosition,         displaySettings.trackPosition)
    localStorage.setItem(KEYS.trackColor,            displaySettings.trackColor)
    localStorage.setItem(KEYS.trackBgColor,          displaySettings.trackBgColor)
    localStorage.setItem(KEYS.trackBgOpacity,        String(displaySettings.trackBgOpacity))
    localStorage.setItem(KEYS.photoCounterVisible,   String(displaySettings.photoCounterVisible))
    localStorage.setItem(KEYS.cwVisible,             String(displaySettings.clockWeatherVisible))
    localStorage.setItem(KEYS.cwPosition,            displaySettings.clockWeatherPosition)
    localStorage.setItem(KEYS.cwTimeFormat,          displaySettings.clockWeatherTimeFormat)
    localStorage.setItem(KEYS.cwTempUnit,            displaySettings.clockWeatherTempUnit)
    localStorage.setItem(KEYS.cwCity,                displaySettings.clockWeatherCity)
    localStorage.setItem(KEYS.lyricsVisible,         String(displaySettings.lyricsVisible))
    localStorage.setItem(KEYS.lyricsSize,            String(displaySettings.lyricsSize))
    localStorage.setItem(KEYS.lyricsOpacity,         String(displaySettings.lyricsOpacity))
    localStorage.setItem(KEYS.lyricsPosition,        displaySettings.lyricsPosition)
    localStorage.setItem(KEYS.lyricsSplit,           String(displaySettings.lyricsSplit))
    localStorage.setItem(KEYS.lyricsSplitSide,       displaySettings.lyricsSplitSide)
    emit('display-settings-changed', displaySettings).catch(console.error)
  }, [displaySettings])

  // Emit DLNA photo URLs into the photo-list pipeline when the browsed
  // container changes or the user switches to DLNA photo source.
  useEffect(() => {
    if (photoSource !== 'dlna') return
    const photoUrls = dlnaBrowserPhotos.items
      .filter(item => item.mime.startsWith('image/'))
      .map(item => toDlnaProxy(item.url))
    if (photoUrls.length > 0) {
      emit('photo-list', { paths: photoUrls }).catch(console.error)
    } else if (dlnaBrowserPhotos.server) {
      clearPhotos().catch(console.error)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dlnaBrowserPhotos.items, photoSource])

  // Watch the local photo folder whenever local is the photo source: restores the
  // saved folder at startup, and reloads it when switching back from DLNA.
  useEffect(() => {
    if (photoSource !== 'local') return
    const folder = library.folder ?? localStorage.getItem(KEYS.lastPhotoFolder)
    if (folder) library.setFolder(folder).catch(console.error)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoSource])

  function setConfig(c: SlideshowConfig) {
    setConfigState(c)
    localStorage.setItem(KEYS.slideshowFixedSec,   String(c.fixedSec))
    localStorage.setItem(KEYS.slideshowOrder,      c.order)
    localStorage.setItem(KEYS.slideshowSubfolders, String(c.subfolders))
  }

  // ── Photo navigation ──────────────────────────────────────────────────────
  const indexRef = useRef(-1)

  const showAt = useCallback((idx: number) => {
    if (library.photos.length === 0) return
    const i = ((idx % library.photos.length) + library.photos.length) % library.photos.length
    indexRef.current = i
    const photo = library.photos[i]
    advancePhoto(photo, i, library.photos.length).catch(console.error)
    if (config.order === 'alpha' && library.folder) {
      let map: Record<string, string> = {}
      try {
        const raw = localStorage.getItem(KEYS.lastPhotoPosition)
        if (raw) map = JSON.parse(raw)
      } catch {
        // Corrupted localStorage — start fresh rather than crashing.
      }
      // Prune to at most 50 folders to prevent unbounded growth.
      const keys = Object.keys(map)
      if (keys.length >= 50) {
        map = Object.fromEntries(keys.slice(-49).map(k => [k, map[k]]))
      }
      map[library.folder] = photo
      localStorage.setItem(KEYS.lastPhotoPosition, JSON.stringify(map))
    }
  }, [library.photos, library.folder, config.order])

  const doNext      = useCallback(() => showAt(indexRef.current + 1), [showAt])
  const doPrev      = useCallback(() => showAt(indexRef.current - 1), [showAt])
  const togglePause = useCallback(() => setSlideshowPaused(p => !p), [])

  useEffect(() => {
    if (library.photos.length === 0) {
      clearPhotos().catch(console.error)
      return
    }
    const startIdx = library.initialPhoto ? Math.max(0, library.photos.indexOf(library.initialPhoto)) : 0
    showAt(startIdx)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [library.photos])

  useEffect(() => {
    if (library.folder) library.setFolder(library.folder).catch(console.error)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.subfolders])

  // ── Track / volume → display window ──────────────────────────────────────
  const prevTrackIdRef = useRef<string | null>(null)
  useEffect(() => {
    const track = player.track
    if (!track && prevTrackIdRef.current !== null) {
      prevTrackIdRef.current = null
      emit('track-cleared', {}).catch(console.error)
      return
    }
    if (track && track.id !== prevTrackIdRef.current) {
      prevTrackIdRef.current = track.id
      emit('track-changed', {
        name:      track.name,
        artists:   track.artists,
        albumArt:  track.albumArt,
        id:        track.id,
        duration:  track.duration,
        positionMs: player.positionMs,
        paused:    player.paused,
      }).catch(console.error)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.track?.id])

  const prevVolumeRef = useRef(player.volume)
  useEffect(() => {
    if (Math.abs(player.volume - prevVolumeRef.current) > 0.005) {
      prevVolumeRef.current = player.volume
      emit('volume-changed', { volume: player.volume }).catch(console.error)
    }
  }, [player.volume])

  const prevTickRef = useRef({ positionMs: -1, paused: true })
  useEffect(() => {
    const prev = prevTickRef.current
    if (prev.positionMs === player.positionMs && prev.paused === player.paused) return
    prevTickRef.current = { positionMs: player.positionMs, paused: player.paused }
    emit('playback-tick', { positionMs: player.positionMs, paused: player.paused }).catch(() => {})
  }, [player.positionMs, player.paused])

  // ── Slideshow interval ────────────────────────────────────────────────────
  useEffect(() => {
    if (library.photos.length === 0 || slideshowPaused) return
    const id = setInterval(doNext, config.fixedSec * 1000 + displaySettings.transitionDurationMs)
    return () => clearInterval(id)
  }, [config.fixedSec, displaySettings.transitionDurationMs, library.photos, slideshowPaused, doNext])

  // ── Audio capture ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!player.ready) return
    invoke('start_audio_capture').catch(e => setCaptureError(String(e)))
  }, [player.ready])

  const cycleVisualizerMode = useCallback(() => {
    setDisplaySettings(s => {
      const idx = VISUALIZER_MODE_VALUES.indexOf(s.visualizerMode)
      return { ...s, visualizerMode: VISUALIZER_MODE_VALUES[(idx + 1) % VISUALIZER_MODE_VALUES.length] }
    })
  }, [])

  // Auto-pause slideshow when entering full-screen visualizer; auto-resume when leaving
  const prevVizModeRef = useRef(displaySettings.visualizerMode)
  useEffect(() => {
    const prev = prevVizModeRef.current
    prevVizModeRef.current = displaySettings.visualizerMode
    if (displaySettings.visualizerMode === 'visualizer') {
      setSlideshowPaused(true)
    } else if (prev === 'visualizer') {
      setSlideshowPaused(false)
    }
  }, [displaySettings.visualizerMode])

  function pickPresetIndex(current: number, direction: 1 | -1, order: VisualizerPresetOrder, count: number): number {
    if (count === 0) return 0
    if (order === 'shuffle') {
      if (count === 1) return 0
      const r = Math.floor(Math.random() * (count - 1))
      return r >= current ? r + 1 : r
    }
    return (current + direction + count) % count
  }

  const nextPreset = useCallback(() => {
    setDisplaySettings(s => ({
      ...s,
      visualizerPresetIndex: pickPresetIndex(s.visualizerPresetIndex, 1, s.visualizerPresetOrder, presetNames.length),
    }))
  }, [presetNames.length])

  const prevPreset = useCallback(() => {
    setDisplaySettings(s => ({
      ...s,
      visualizerPresetIndex: pickPresetIndex(s.visualizerPresetIndex, -1, s.visualizerPresetOrder, presetNames.length),
    }))
  }, [presetNames.length])

  // Auto-advance preset on music change
  const prevTrackIdForPresetRef = useRef<string | null>(null)
  useEffect(() => {
    const id = player.track?.id ?? null
    const prev = prevTrackIdForPresetRef.current
    prevTrackIdForPresetRef.current = id
    if (prev === null || id === null || id === prev) return
    if (displaySettings.visualizerPresetChange === 'music') nextPreset()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.track?.id])

  // Auto-advance preset on timer
  useEffect(() => {
    if (displaySettings.visualizerPresetChange !== 'timer') return
    const ms = Math.max(1, displaySettings.visualizerPresetTimerMin) * 60_000
    const id = setInterval(nextPreset, ms)
    return () => clearInterval(id)
  }, [displaySettings.visualizerPresetChange, displaySettings.visualizerPresetTimerMin, nextPreset])

  const toggleTrackOverlay = useCallback(() => {
    setDisplaySettings(s => ({ ...s, trackOverlayVisible: !s.trackOverlayVisible }))
  }, [])

  const toggleBattery = useCallback(() => {
    setDisplaySettings(s => ({ ...s, batteryVisible: !s.batteryVisible }))
  }, [])

  const togglePhotoCounter = useCallback(() => {
    setDisplaySettings(s => ({ ...s, photoCounterVisible: !s.photoCounterVisible }))
  }, [])

  const toggleClockWeather = useCallback(() => {
    setDisplaySettings(s => ({ ...s, clockWeatherVisible: !s.clockWeatherVisible }))
  }, [])

  const toggleLyrics = useCallback(() => {
    setDisplaySettings(s => ({ ...s, lyricsVisible: !s.lyricsVisible }))
  }, [])

  const musicNext   = useCallback(() => { player.nextTrack()  }, [player])
  const musicPrev   = useCallback(() => { player.prevTrack()  }, [player])
  const musicToggle = useCallback(() => { player.togglePlay() }, [player])
  const volumeUp    = useCallback(() => {
    if (source === 'external') { invoke('send_media_key', { key: 'vol_up' }).catch(e => console.error('[volume]', e)); return }
    player.setVolume(Math.min(1, player.volume + 0.05))
  }, [source, player])
  const volumeDown  = useCallback(() => {
    if (source === 'external') { invoke('send_media_key', { key: 'vol_down' }).catch(e => console.error('[volume]', e)); return }
    player.setVolume(Math.max(0, player.volume - 0.05))
  }, [source, player])

  const handleRemoteToggle = useCallback(async (enable: boolean) => {
    if (enable) {
      remoteEnabledRef.current = true
      setRemoteStarting(true)
      setRemoteError(null)
      try {
        const info = await invoke<{ ip: string; port: number }>('start_remote_server')
        if (!remoteEnabledRef.current) {
          invoke('stop_remote_server').catch(() => {})
          return
        }
        setRemoteInfo(info)
        setRemoteEnabled(true)
      } catch (e) {
        setRemoteError(String(e))
        setRemoteEnabled(false)
      } finally {
        setRemoteStarting(false)
      }
    } else {
      remoteEnabledRef.current = false
      invoke('stop_remote_server').catch(() => {})
      setRemoteEnabled(false)
      setRemoteStarting(false)
      setRemoteInfo(null)
      setRemoteError(null)
    }
  }, [])

  useHotkeys({ onNext: doNext, onPrev: doPrev, onTogglePause: togglePause, onCycleVisualizerMode: cycleVisualizerMode, onNextPreset: nextPreset, onPrevPreset: prevPreset, onToggleTrackOverlay: toggleTrackOverlay, onToggleBattery: toggleBattery, onTogglePhotoCounter: togglePhotoCounter, onToggleClockWeather: toggleClockWeather, onToggleLyrics: toggleLyrics, onMusicPrev: musicPrev, onMusicToggle: musicToggle, onMusicNext: musicNext, onVolumeUp: volumeUp, onVolumeDown: volumeDown, onToggleHelp: () => setHelpOpen(v => !v) })

  useEffect(() => {
    const unlisten = listen<{ action: string }>('display-hotkey', ({ payload }) => {
      if (payload.action === 'next')     doNext()
      if (payload.action === 'prev')     doPrev()
      if (payload.action === 'pause')    togglePause()
      if (payload.action === 'cycle-viz-mode') cycleVisualizerMode()
      if (payload.action === 'next-preset')    nextPreset()
      if (payload.action === 'prev-preset')    prevPreset()
      if (payload.action === 'track')    toggleTrackOverlay()
      if (payload.action === 'battery')  toggleBattery()
      if (payload.action === 'counter')  togglePhotoCounter()
      if (payload.action === 'clock')    toggleClockWeather()
      if (payload.action === 'lyrics')        toggleLyrics()
      if (payload.action === 'music-next')    musicNext()
      if (payload.action === 'music-prev')    musicPrev()
      if (payload.action === 'music-toggle')  musicToggle()
      if (payload.action === 'vol-up')        volumeUp()
      if (payload.action === 'vol-down')      volumeDown()
    })
    return () => { unlisten.then(fn => fn()) }
  }, [doNext, doPrev, togglePause, cycleVisualizerMode, nextPreset, prevPreset, toggleTrackOverlay, toggleBattery, togglePhotoCounter, toggleClockWeather, toggleLyrics, musicNext, musicPrev, musicToggle, volumeUp, volumeDown])

  // Pause the outgoing player on source switch; user controls resume from there.
  // local/dlna auto-pause via active=false in useLocalPlayer — only spotify and external need explicit handling.
  const prevSourceRef = useRef(source)
  useEffect(() => {
    const prev = prevSourceRef.current
    prevSourceRef.current = source
    if (prev === source) return
    if (prev === 'spotify'  && !spotifyPlayer.paused) spotifyPlayer.togglePlay()
    if (prev === 'external' && !externalPlayer.paused) invoke('send_media_key', { key: 'play_pause' }).catch(e => console.error('[source switch]', e))
    localStorage.setItem(KEYS.audioSource, source)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source])

  // Auto-switch to Spotify when a remote device starts playback while another source is active.

  const prevSpotifyPausedRef = useRef(true)
  useEffect(() => {
    const wasPaused = prevSpotifyPausedRef.current
    prevSpotifyPausedRef.current = spotifyPlayer.paused
    if (!wasPaused || spotifyPlayer.paused || source === 'spotify') return
    if (!player.paused) player.togglePlay()
    setSource('spotify')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spotifyPlayer.paused])

  const setLocalFolder = useCallback((folder: string) => {
    setLocalFolderState(folder)
    localStorage.setItem(KEYS.localAudioFolder, folder)
  }, [])

  useEffect(() => {
    if (!localFolder) return
    localStorage.setItem(KEYS.localAudioRecursive, String(localRecursive))
    invoke<string[]>('scan_audio_folder', { path: localFolder, recursive: localRecursive })
      .then(paths => setLocalPlaylist(paths.map(path => ({ path }))))
      .catch(err => console.error('[ControlPanel] scan_audio_folder failed:', err))
  }, [localFolder, localRecursive])

  useEffect(() => {
    if (!remoteInfo) { setQrDataUrl(null); return }
    const url = `http://${remoteInfo.ip}:${remoteInfo.port}`
    import('qrcode').then(QRCode => {
      QRCode.toDataURL(url, { width: 150, margin: 1 }).then(setQrDataUrl).catch(() => {})
    })
  }, [remoteInfo])

  // ── Render ────────────────────────────────────────────────────────────────

  const [showClientIdSetup, setShowClientIdSetup] = useState(false)

  function handleLogin() {
    if (!clientId) { setShowClientIdSetup(true); return }
    login()
  }

  async function handleClientIdSave(id: string) {
    await saveClientId(id)
    setShowClientIdSetup(false)
    login()
  }

  const hasErrors = !!(authError || spotifyPlayer.error || localPlayer.error || dlnaPlayer.error || captureError)

  if (showClientIdSetup) {
    return <ClientIdSetup onSave={handleClientIdSave} onBack={() => setShowClientIdSetup(false)} />
  }

  const setVisualizerMode = (m: DisplaySettings['visualizerMode']) => setDisplaySettings(s => ({ ...s, visualizerMode: m }))

  return (
    <div className="pd-root" style={{
      height: '100vh', display: 'flex', flexDirection: 'column',
      overflow: 'hidden', minWidth: 380,
    }}>

      {/* ── Header ────────────────────────────────────────────────────── */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 10px 10px 16px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 24, height: 24, borderRadius: 7, background: THEME.accent, color: '#06140B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="pulse" size={14} strokeWidth={2.5} />
          </div>
          <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: -0.1 }}>Party Display</span>
        </div>
        <button className="pd-icon-btn" onClick={() => setHelpOpen(true)} title="Help" aria-label="Help and hotkeys">
          <Icon name="help" />
        </button>
      </header>

      {/* ── Player: full on the Music tab, one line elsewhere ─────────── */}
      <section aria-label="Now playing" style={{
        margin: '0 12px', flexShrink: 0, background: THEME.surface,
        borderRadius: tab === 'music' ? 16 : 14,
        padding: tab === 'music' ? 14 : '8px 8px 8px 10px',
        display: 'flex', flexDirection: 'column', gap: 12,
      }}>
        {tab === 'music' ? (
          <>
            <NowPlaying
              track={player.track}
              badge={<span style={{ fontSize: 11, fontWeight: 600, color: THEME.muted, border: `1px solid ${THEME.line}`, borderRadius: 999, padding: '3px 9px', flexShrink: 0 }}>{sourceName}</span>}
            />
            <PlayerControls
              track={player.track}
              paused={player.paused}
              positionMs={player.positionMs}
              shuffle={player.shuffle}
              togglePlay={player.togglePlay}
              nextTrack={player.nextTrack}
              prevTrack={player.prevTrack}
              seek={player.seek}
              toggleShuffle={player.toggleShuffle}
              hideShuffle={source === 'external'}
              volume={source !== 'external' ? player.volume : undefined}
              onVolume={source !== 'external' ? player.setVolume : undefined}
            />
          </>
        ) : (
          <MiniPlayer
            track={player.track} paused={player.paused} sourceName={sourceName}
            togglePlay={player.togglePlay} nextTrack={player.nextTrack} prevTrack={player.prevTrack}
          />
        )}
      </section>

      {/* ── Tabs ──────────────────────────────────────────────────────── */}
      <nav aria-label="Sections" style={{ display: 'flex', margin: '8px 12px 0', borderBottom: `1px solid ${THEME.raised}`, flexShrink: 0 }}>
        {TABS.map(t => (
          <button key={t} className={`pd-tab${tab === t ? ' on' : ''}`} aria-current={tab === t ? 'page' : undefined} onClick={() => setTab(t)}>
            <Icon name={TAB_META[t].icon} />
            {TAB_META[t].label}
          </button>
        ))}
      </nav>

      {/* ── Scrollable tab content ────────────────────────────────────── */}
      {/* Outer div ONLY scrolls — no flex here, otherwise flex-shrink
          compresses sibling cards instead of letting the container overflow */}
      <div className="pd-scroll" style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '14px 12px 20px', minHeight: 'min-content' }}>

        {hasErrors && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {authError           && <ErrorBanner>Auth: {authError}</ErrorBanner>}
            {spotifyPlayer.error && <ErrorBanner>Spotify: {spotifyPlayer.error}</ErrorBanner>}
            {localPlayer.error   && <ErrorBanner>Local: {localPlayer.error}</ErrorBanner>}
            {dlnaPlayer.error    && <ErrorBanner>DLNA: {dlnaPlayer.error}</ErrorBanner>}
            {captureError        && <ErrorBanner>Capture: {captureError}</ErrorBanner>}
          </div>
        )}

        {/* ── Music ─────────────────────────────────────────────────── */}
        {tab === 'music' && (
          <>
            <SectionLabel>Source</SectionLabel>
            <Segmented label="Music source" value={source} options={SOURCE_OPTIONS} onChange={setSource} />
            {source === 'spotify'  && <SpotifySource authenticated={authenticated} loading={loading} hasTrack={!!spotifyPlayer.track} onLogin={handleLogin} onLogout={logout} />}
            {source === 'local'    && <LocalFilesSource folder={localFolder} trackCount={localPlaylist.length} recursive={localRecursive} onFolderPick={setLocalFolder} onRecursiveChange={setLocalRecursive} />}
            {source === 'dlna'     && (
              <section className="pd-group" aria-label="DLNA music">
                <div className="pd-body">
                  <DlnaBrowser browser={dlnaBrowserMusic} mimePrefix="audio/" itemCountText={n => `${n} audio track(s) ready`} />
                </div>
              </section>
            )}
            {source === 'external' && <ExternalSource track={externalPlayer.track} />}
          </>
        )}

        {/* ── Photos ────────────────────────────────────────────────── */}
        {tab === 'photos' && (
          <>
            <SectionLabel right={
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <StatusChip on={!slideshowPaused}>{slideshowPaused ? 'Paused' : 'Running'}</StatusChip>
                <button className="pd-btn" style={{ height: 28 }} onClick={togglePause} title="Space">
                  <Icon name={slideshowPaused ? 'play' : 'pause'} size={12} />
                  {slideshowPaused ? 'Resume' : 'Pause'}
                </button>
              </div>
            }>Slideshow</SectionLabel>

            <Segmented label="Photo source" value={photoSource} options={PHOTO_SOURCE_OPTIONS} onChange={setPhotoSource} />

            {photoSource === 'local' ? (
              <section className="pd-group" aria-label="Photo folder">
                <div className="pd-row" style={{ display: 'block' }}>
                  <FolderPicker folder={library.folder} photoCount={library.photos.length} onPick={library.setFolder} />
                </div>
                <label className="pd-row" style={{ cursor: 'pointer' }}>
                  <span style={rowLabel}>Include subfolders</span>
                  <Switch checked={config.subfolders} onChange={e => setConfig({ ...config, subfolders: e.target.checked })} />
                </label>
              </section>
            ) : (
              <section className="pd-group" aria-label="DLNA photos">
                <div className="pd-body">
                  <DlnaBrowser browser={dlnaBrowserPhotos} mimePrefix="image/" itemCountText={n => `${n} photo(s) loaded`} />
                </div>
              </section>
            )}

            <SectionLabel>Playback</SectionLabel>
            <section className="pd-group" aria-label="Slideshow playback">
              <SlideshowConfigPanel config={config} onChange={setConfig} hasPhotos={library.photos.length > 0} showSubfolders={false} />
            </section>

            <SectionLabel>Look</SectionLabel>
            <DisplaySettingsPanel settings={displaySettings} onChange={setDisplaySettings} sections={SLIDESHOW_SECTIONS} />
          </>
        )}

        {/* ── Visuals ───────────────────────────────────────────────── */}
        {tab === 'visuals' && (
          <>
            {displaySettings.visualizerMode === 'photos' && (
              <Hint>The visualizer is hidden. Switch <strong style={{ color: THEME.text, fontWeight: 600 }}>On screen</strong> below to Visualizer or Split to see it.</Hint>
            )}

            <SectionLabel>Now showing</SectionLabel>
            <section className="pd-group" aria-label="Current preset">
              <div className="pd-row" style={{ gap: 8 }}>
                <button className="pd-icon-btn filled" onClick={prevPreset} title="Previous preset (PgDn)" aria-label="Previous preset">
                  <Icon name="chevronL" />
                </button>
                <div style={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
                  <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={presetNames[displaySettings.visualizerPresetIndex]}>
                    {presetNames[displaySettings.visualizerPresetIndex] ?? '—'}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 4 }}><Kbd>PgDn</Kbd><Kbd>PgUp</Kbd></div>
                </div>
                <button className="pd-icon-btn filled" onClick={nextPreset} title="Next preset (PgUp)" aria-label="Next preset">
                  <Icon name="chevronR" />
                </button>
              </div>
            </section>

            {displaySettings.visualizerMode === 'split' && (
              <section className="pd-group" aria-label="Split view">
                <div className="pd-row">
                  <span style={rowLabel}>Visualizer side</span>
                  <div style={{ width: 150 }}>
                    <Segmented label="Visualizer side" raised value={displaySettings.visualizerSplitSide} options={SIDE_OPTIONS}
                      onChange={side => setDisplaySettings(s => ({ ...s, visualizerSplitSide: side }))} />
                  </div>
                </div>
              </section>
            )}

            <SectionLabel>Auto-change</SectionLabel>
            <section className="pd-group" aria-label="Auto-change presets">
              <div className="pd-body">
                <span style={{ color: THEME.muted }}>Next preset</span>
                <Segmented label="When presets change" raised value={displaySettings.visualizerPresetChange} options={CHANGE_OPTIONS}
                  onChange={c => setDisplaySettings(s => ({ ...s, visualizerPresetChange: c }))} />
              </div>
              {displaySettings.visualizerPresetChange === 'timer' && (
                <div className="pd-row">
                  <label htmlFor="pd-preset-timer" style={rowLabel}>Every</label>
                  <input
                    id="pd-preset-timer"
                    type="number" min={1} max={60}
                    value={displaySettings.visualizerPresetTimerMin}
                    onChange={e => setDisplaySettings(s => ({ ...s, visualizerPresetTimerMin: Math.min(60, Math.max(1, Number(e.target.value) || 1)) }))}
                    className="pd-input"
                  />
                  <span style={{ color: THEME.muted, fontSize: 12 }}>min</span>
                </div>
              )}
              <div className="pd-row">
                <span style={rowLabel}>Order</span>
                <div style={{ width: 190 }}>
                  <Segmented label="Preset order" raised value={displaySettings.visualizerPresetOrder} options={ORDER_OPTIONS}
                    onChange={(o: VisualizerPresetOrder) => setDisplaySettings(s => ({ ...s, visualizerPresetOrder: o }))} />
                </div>
              </div>
            </section>
          </>
        )}

        {/* ── Overlays ──────────────────────────────────────────────── */}
        {tab === 'overlays' && (
          <DisplaySettingsPanel settings={displaySettings} onChange={setDisplaySettings} sections={OVERLAY_SECTIONS} />
        )}

        {/* ── Remote ────────────────────────────────────────────────── */}
        {tab === 'remote' && (
          <>
            <section className="pd-group" aria-label="Phone remote">
              <label className="pd-row" style={{ cursor: remoteStarting ? 'wait' : 'pointer' }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: THEME.raised, color: THEME.muted, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon name="phone" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>Phone remote</div>
                  <div style={{ fontSize: 12, color: THEME.muted, marginTop: 2 }}>
                    {remoteStarting ? 'Starting…' : remoteInfo ? 'Scan the code or open the address on your phone' : 'Control Party Display from your phone'}
                  </div>
                </div>
                <Switch
                  aria-label="Phone remote"
                  checked={remoteEnabled}
                  disabled={remoteStarting}
                  onChange={e => handleRemoteToggle(e.target.checked)}
                />
              </label>
              {remoteInfo && (
                <div className="pd-body" style={{ alignItems: 'center', gap: 14, paddingTop: 16, paddingBottom: 16 }}>
                  {qrDataUrl && (
                    <div style={{ background: '#fff', borderRadius: 12, padding: 8 }}>
                      <img src={qrDataUrl} width={150} height={150} alt="QR code for remote control" style={{ display: 'block' }} />
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                    <span style={{ fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 12 }}>
                      http://{remoteInfo.ip}:{remoteInfo.port}
                    </span>
                    <button className="pd-btn" style={{ height: 28 }} onClick={() => navigator.clipboard.writeText(`http://${remoteInfo.ip}:${remoteInfo.port}`)}>
                      <Icon name="copy" size={13} />Copy
                    </button>
                  </div>
                </div>
              )}
            </section>
            {remoteError && <ErrorBanner>{remoteError}</ErrorBanner>}
          </>
        )}

        </div>{/* end inner flex column */}
      </div>{/* end scroll container */}

      {/* ── Display dock: what's on the TV, always in reach ───────────── */}
      <footer style={{ flexShrink: 0, borderTop: `1px solid ${THEME.raised}`, background: '#121417', padding: '12px 14px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 76, fontSize: 11, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: THEME.faint }} title="M cycles modes">
            On screen
          </span>
          <div style={{ flex: 1 }}>
            <Segmented label="What the display shows" value={displaySettings.visualizerMode} options={MODE_OPTIONS} onChange={setVisualizerMode} />
          </div>
        </div>
        <DisplayWindowControls />
      </footer>

      {helpOpen && <HelpPanel onClose={() => setHelpOpen(false)} />}
    </div>
  )
}
