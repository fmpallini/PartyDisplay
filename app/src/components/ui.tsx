/** Shared building blocks for the control window (see ui.css). */
import { useId } from 'react'
import type { ReactNode, CSSProperties, InputHTMLAttributes } from 'react'
import './ui.css'

export const THEME = {
  bg:         '#0E0F11',
  surface:    '#16181C',
  raised:     '#1E2126',
  line:       '#2A2E34',
  text:       '#EDEEF0',
  muted:      '#A3A8AF',
  faint:      '#8A9098',
  accent:     '#1db954',
  accentSoft: 'rgba(29,185,84,.14)',
  danger:     '#F26D6D',
} as const

// ── Icons (stroke icons, 24×24 grid) ─────────────────────────────────────────

const ICONS = {
  music:    <><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></>,
  image:    <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" /></>,
  pulse:    <path d="M3 12h3l3-8 4 16 3-8h5" />,
  layers:   <><path d="M12 2 2 7l10 5 10-5-10-5z" /><path d="m2 17 10 5 10-5" /><path d="m2 12 10 5 10-5" /></>,
  phone:    <><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></>,
  help:     <><circle cx="12" cy="12" r="10" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" /><path d="M12 17h.01" /></>,
  info:     <><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></>,
  shuffle:  <><path d="M16 3h5v5" /><path d="M4 20 21 3" /><path d="M21 16v5h-5" /><path d="M15 15l6 6" /><path d="M4 4l5 5" /></>,
  volume:   <><path d="M11 5 6 9H2v6h4l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /></>,
  monitor:  <><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" /></>,
  cast:     <><rect x="2" y="7" width="20" height="15" rx="2" /><polyline points="17 2 12 7 7 2" /></>,
  chromecast: <><path d="M2 16.1A5 5 0 0 1 5.9 20M2 12.05A9 9 0 0 1 9.95 20M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6" /><path d="M2 20h.01" /></>,
  folder:   <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />,
  server:   <><rect x="2" y="3" width="20" height="8" rx="2" /><rect x="2" y="13" width="20" height="8" rx="2" /><path d="M6 7h.01M6 17h.01" /></>,
  chevronL: <path d="m15 18-6-6 6-6" />,
  chevronR: <path d="m9 18 6-6-6-6" />,
  back:     <path d="M19 12H5M12 19l-7-7 7-7" />,
  check:    <path d="M20 6 9 17l-5-5" />,
  clock:    <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
  lyrics:   <path d="M4 7h16M4 12h16M4 17h10" />,
  battery:  <><rect x="2" y="7" width="18" height="10" rx="2" /><path d="M22 11v2" /><path d="M6 11v2" /></>,
  hash:     <path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18" />,
  bell:     <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>,
  close:    <path d="M18 6 6 18M6 6l12 12" />,
  external: <><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>,
  copy:     <><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>,
} as const

export type IconName = keyof typeof ICONS | 'play' | 'pause' | 'prev' | 'next'

export function Icon({ name, size = 18, strokeWidth = 2, style }: {
  name: IconName; size?: number; strokeWidth?: number; style?: CSSProperties
}) {
  // Transport glyphs are filled; everything else is stroked.
  if (name === 'play' || name === 'pause' || name === 'prev' || name === 'next') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ flexShrink: 0, ...style }}>
        {name === 'play'  && <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z" />}
        {name === 'pause' && <><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></>}
        {name === 'prev'  && <><path d="M19 20 9 12l10-8v16z" /><rect x="4" y="5" width="2.5" height="14" rx="1" /></>}
        {name === 'next'  && <><path d="M5 4l10 8-10 8V4z" /><rect x="17.5" y="5" width="2.5" height="14" rx="1" /></>}
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, ...style }}>
      {ICONS[name]}
    </svg>
  )
}

// ── Layout ───────────────────────────────────────────────────────────────────

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 20, padding: '0 4px' }}>
      <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: THEME.faint }}>
        {children}
      </span>
      {right}
    </div>
  )
}

/** A label above a control, for two-column settings grids. */
export function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
      <span style={{ fontSize: 11, color: THEME.faint }}>{label}</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: THEME.muted, fontSize: 12 }}>{children}</span>
    </label>
  )
}

export const grid2: CSSProperties = { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '12px 14px' }

export function Hint({ children, icon = true }: { children: ReactNode; icon?: boolean }) {
  return (
    <div style={{ display: 'flex', gap: 8, color: THEME.muted, fontSize: 12, lineHeight: 1.5 }}>
      {icon && <Icon name="info" size={15} style={{ marginTop: 2 }} />}
      <span>{children}</span>
    </div>
  )
}

export function ErrorBanner({ children }: { children: ReactNode }) {
  return (
    <div role="alert" style={{ background: 'rgba(242,109,109,.12)', border: '1px solid rgba(242,109,109,.3)', borderRadius: 10, padding: '8px 12px', color: THEME.danger, fontSize: 12 }}>
      {children}
    </div>
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd style={{ fontSize: 10, fontWeight: 600, color: THEME.muted, border: `1px solid ${THEME.line}`, borderRadius: 5, padding: '1px 6px', fontFamily: 'ui-monospace, Consolas, monospace' }}>
      {children}
    </kbd>
  )
}

// ── Controls ─────────────────────────────────────────────────────────────────

/** Segmented control backed by native radio inputs (keyboard + screen-reader friendly). */
export function Segmented<T extends string>({ value, options, onChange, label, raised }: {
  value:    T
  options:  readonly { value: T; label: string }[]
  onChange: (v: T) => void
  label:    string
  raised?:  boolean
}) {
  const name = useId()
  return (
    <div role="radiogroup" aria-label={label} className={`pd-seg${raised ? ' on-raised' : ''}`}>
      {options.map(o => (
        <label key={o.value} className={`pd-seg-item${o.value === value ? ' on' : ''}`}>
          <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} />
          {o.label}
        </label>
      ))}
    </div>
  )
}

/** On/off switch: a styled native checkbox. */
export function Switch(props: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'>) {
  return <input type="checkbox" className="pd-switch" {...props} />
}

/** Range slider with a filled track. */
export function Range({ value, min, max, step, onChange, label, light, style }: {
  value: number; min: number; max: number; step?: number
  onChange: (v: number) => void; label: string; light?: boolean; style?: CSSProperties
}) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  return (
    <input
      type="range" min={min} max={max} step={step} value={value} aria-label={label}
      onChange={e => onChange(Number(e.target.value))}
      className={`pd-range${light ? ' light' : ''}`}
      style={{ ['--pct' as string]: `${Math.min(100, Math.max(0, pct))}%`, ...style }}
    />
  )
}

export type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
const CORNERS: { value: Corner; label: string; pos: CSSProperties }[] = [
  { value: 'top-left',     label: 'Top left',     pos: { top: 5, left: 5 } },
  { value: 'top-right',    label: 'Top right',    pos: { top: 5, right: 5 } },
  { value: 'bottom-left',  label: 'Bottom left',  pos: { bottom: 5, left: 5 } },
  { value: 'bottom-right', label: 'Bottom right', pos: { bottom: 5, right: 5 } },
]

/** Picks a screen corner by clicking it on a small screen schematic. */
export function CornerPicker({ value, onChange, label }: { value: Corner; onChange: (c: Corner) => void; label: string }) {
  return (
    <div role="group" aria-label={label}
      style={{ position: 'relative', width: 88, height: 50, borderRadius: 6, border: `1px solid ${THEME.line}`, background: THEME.bg, flexShrink: 0 }}>
      {CORNERS.map(c => (
        <button key={c.value} type="button" aria-label={c.label} aria-pressed={c.value === value} title={c.label}
          className={`pd-corner${c.value === value ? ' on' : ''}`} style={c.pos} onClick={() => onChange(c.value)} />
      ))}
    </div>
  )
}
