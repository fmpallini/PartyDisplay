import type { ReactNode } from 'react'
import type { TrackInfo } from '../lib/player-types'
import { Icon, THEME } from './ui'

interface Props {
  track:  TrackInfo | null
  /** Optional element on the right, e.g. the active source. */
  badge?: ReactNode
}

export default function NowPlaying({ track, badge }: Props) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      {track?.albumArt ? (
        <img src={track.albumArt} alt="album art" width={56} height={56} style={{ borderRadius: 10, objectFit: 'cover', flexShrink: 0 }} />
      ) : (
        <div style={{ width: 56, height: 56, borderRadius: 10, background: '#24282E', color: THEME.faint, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon name="music" size={22} />
        </div>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        {track ? (
          <>
            <p style={{ margin: 0, fontWeight: 600, color: THEME.text, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {track.name}
            </p>
            <p style={{ margin: '2px 0 0', color: THEME.muted, fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{track.artists}</p>
          </>
        ) : (
          <p style={{ margin: 0, color: THEME.faint, fontSize: 13 }}>No track</p>
        )}
      </div>
      {badge}
    </div>
  )
}
