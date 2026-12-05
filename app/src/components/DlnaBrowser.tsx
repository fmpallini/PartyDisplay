import { useMemo } from 'react'
import type { DlnaBrowserState } from '../hooks/useDlnaBrowser'
import { ErrorBanner, Icon, THEME } from './ui'

interface Props {
  browser:        DlnaBrowserState
  mimePrefix:     string
  itemCountText:  (n: number) => string
}

const listBtn: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 36,
  padding: '6px 10px', borderRadius: 8, border: 0, background: THEME.raised,
  color: THEME.text, cursor: 'pointer', fontSize: 12, textAlign: 'left',
}

const note: React.CSSProperties = { margin: 0, color: THEME.muted, fontSize: 12 }

export function DlnaBrowser({ browser, mimePrefix, itemCountText }: Props) {
  const itemCount = useMemo(
    () => browser.items.filter(i => i.mime.startsWith(mimePrefix)).length,
    [browser.items, mimePrefix],
  )

  if (!browser.server) {
    return (
      <>
        <button onClick={browser.discover} disabled={browser.discovering} className="pd-btn primary" style={{ alignSelf: 'flex-start' }}>
          {browser.discovering ? 'Searching…' : 'Discover DLNA Servers'}
        </button>
        {!browser.discovering && browser.servers.length === 0 && (
          <p style={note}>No DLNA servers found. Press Discover to search.</p>
        )}
        {browser.servers.map(s => (
          <button key={s.location} onClick={() => browser.selectServer(s)} style={listBtn}>
            <Icon name="server" size={16} style={{ color: THEME.muted }} />
            <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</span>
            <Icon name="chevronR" size={16} style={{ color: THEME.faint }} />
          </button>
        ))}
      </>
    )
  }

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', minWidth: 0 }}>
        {browser.breadcrumb.length > 0 && (
          <button onClick={browser.back} className="pd-icon-btn filled" style={{ width: 28, height: 28, borderRadius: 8 }} title="Back" aria-label="Back">
            <Icon name="back" size={14} />
          </button>
        )}
        <button
          onClick={browser.reset}
          style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: THEME.accent, cursor: 'pointer', fontSize: 12, fontWeight: 600, padding: 0 }}
          title="Back to server list"
        >
          <Icon name="server" size={14} />{browser.server.name}
        </button>
        {browser.breadcrumb.map(c => (
          <span key={c.id} style={{ color: THEME.faint, fontSize: 12 }}>/ {c.title}</span>
        ))}
      </div>

      {browser.loading && <p style={note}>Loading…</p>}
      {browser.error && <ErrorBanner>{browser.error}</ErrorBanner>}

      {browser.containers.map(c => (
        <button key={c.id} onClick={() => browser.browse(c)} style={listBtn}>
          <Icon name="folder" size={16} style={{ color: THEME.muted }} />
          <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</span>
          <Icon name="chevronR" size={16} style={{ color: THEME.faint }} />
        </button>
      ))}

      {itemCount > 0 && (
        <p style={{ ...note, color: THEME.accent }}>{itemCountText(itemCount)}</p>
      )}
      {!browser.loading && browser.containers.length === 0 && itemCount === 0 && (
        <p style={note}>Folder is empty.</p>
      )}
    </>
  )
}
