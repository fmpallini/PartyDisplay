import { useEffect } from 'react'
import { HOTKEYS } from '../lib/hotkeys'

/** Semi-transparent hotkey cheat sheet for the display window (toggled with F1). */
export function HotkeyOverlay({ onClose }: { onClose: () => void }) {
  // Esc closes the overlay. Capture phase runs before the window's own Esc handling
  // (exit fullscreen), so the first Esc only dismisses the overlay.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 300,
        background: 'rgba(0,0,0,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div style={{
        background: 'rgba(16,16,16,0.72)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 14,
        padding: '22px 30px',
        maxWidth: '90vw', maxHeight: '90vh', overflowY: 'auto',
        color: '#fff',
        boxShadow: '0 8px 40px rgba(0,0,0,0.6)',
      }}>
        <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: '#1db954', marginBottom: 14 }}>
          Keyboard shortcuts
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, auto auto)', columnGap: 18, rowGap: 9, alignItems: 'center' }}>
          {HOTKEYS.map(({ key, action }) => (
            <div key={key} style={{ display: 'contents' }}>
              <kbd style={{
                justifySelf: 'end',
                background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.22)',
                borderRadius: 5, padding: '2px 8px',
                fontSize: 14, fontFamily: 'inherit', fontWeight: 600, whiteSpace: 'nowrap',
              }}>{key}</kbd>
              <span style={{ fontSize: 15, color: 'rgba(255,255,255,0.82)', paddingRight: 14 }}>{action}</span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 16, fontSize: 12, color: 'rgba(255,255,255,0.5)', textAlign: 'center' }}>
          Press F1 or Esc, or click anywhere, to close
        </div>
      </div>
    </div>
  )
}
