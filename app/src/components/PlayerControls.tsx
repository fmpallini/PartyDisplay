import type { TrackInfo } from '../lib/player-types'
import { Icon, Range, THEME } from './ui'

interface Props {
  track:         TrackInfo | null
  paused:        boolean
  positionMs:    number
  shuffle:       boolean
  togglePlay:    () => void
  nextTrack:     () => void
  prevTrack:     () => void
  seek:          (ms: number) => void
  toggleShuffle: () => void
  hideShuffle?:  boolean
  /** When given, a volume slider (0–1) is shown next to the transport buttons. */
  volume?:       number
  onVolume?:     (v: number) => void
}

function fmt(ms: number): string {
  const s = Math.floor(Math.max(0, ms) / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function PlayerControls({ track, paused, positionMs, shuffle, togglePlay, nextTrack, prevTrack, seek, toggleShuffle, hideShuffle, volume, onVolume }: Props) {
  const duration  = track?.duration ?? 0
  const remaining = Math.max(0, duration - positionMs)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

      {/* Seek bar + times — only when track metadata is available */}
      {track && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <input
            type="range" min={0} max={duration} value={positionMs}
            onChange={e => seek(Number(e.target.value))}
            aria-label="Seek"
            className="pd-range light"
            style={{ ['--pct' as string]: `${duration > 0 ? (positionMs / duration) * 100 : 0}%` }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: THEME.faint, fontVariantNumeric: 'tabular-nums' }}>
            <span>{fmt(positionMs)}</span>
            <span>-{fmt(remaining)} / {fmt(duration)}</span>
          </div>
        </div>
      )}

      {/* Transport */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {!hideShuffle && (
          <button className={`pd-icon-btn${shuffle ? ' active' : ''}`} onClick={toggleShuffle}
            title={shuffle ? 'Shuffle on' : 'Shuffle off'} aria-pressed={shuffle}>
            <Icon name="shuffle" />
          </button>
        )}
        <button className="pd-icon-btn" style={{ color: THEME.text }} onClick={prevTrack} title="Previous">
          <Icon name="prev" size={20} />
        </button>
        <button onClick={togglePlay} title={paused ? 'Play' : 'Pause'}
          style={{ width: 44, height: 44, borderRadius: '50%', border: 0, background: THEME.text, color: THEME.bg,
                   display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}>
          <Icon name={paused ? 'play' : 'pause'} size={18} />
        </button>
        <button className="pd-icon-btn" style={{ color: THEME.text }} onClick={nextTrack} title="Next">
          <Icon name="next" size={20} />
        </button>

        {volume !== undefined && onVolume && (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, marginLeft: 8, color: THEME.muted, minWidth: 0 }}>
            <Icon name="volume" />
            <Range value={volume} min={0} max={1} step={0.02} onChange={onVolume} label="Volume" style={{ flex: 1, minWidth: 0 }} />
            <span style={{ fontSize: 11, width: 26, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
              {Math.round(volume * 100)}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
