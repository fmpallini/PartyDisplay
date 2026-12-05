import { safeBool, safeEnum, safeNum } from '../lib/utils'
import { KEYS } from '../lib/storage-keys'
import { CornerPicker, Field, Hint, Icon, Kbd, Switch, THEME, grid2 } from './ui'
import type { IconName } from './ui'

export type VisualizerMode        = 'photos' | 'visualizer' | 'split'
export type VisualizerPresetOrder  = 'alpha' | 'shuffle'
export type VisualizerPresetChange = 'manual' | 'music' | 'timer'

export const VISUALIZER_MODE_VALUES          = ['photos', 'visualizer', 'split'] as const
export const VISUALIZER_SIDE_VALUES          = ['left', 'right'] as const
export const VISUALIZER_PRESET_ORDER_VALUES  = ['alpha', 'shuffle'] as const
export const VISUALIZER_PRESET_CHANGE_VALUES = ['manual', 'music', 'timer'] as const

export type TransitionEffect =
  | 'fade'
  | 'slide-left'
  | 'slide-right'
  | 'slide-up'
  | 'slide-down'
  | 'zoom-in'
  | 'zoom-out'
  | 'blur'
  | 'random'

export type ImageFit = 'cover' | 'contain'

export type TrackPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export interface DisplaySettings {
  toastDurationMs:      number
  songZoom:             number
  volumeZoom:           number
  transitionEffect:     TransitionEffect
  transitionDurationMs: number
  imageFit:             ImageFit
  visualizerMode:           VisualizerMode
  visualizerSplitSide:      'left' | 'right'
  visualizerPresetIndex:    number
  visualizerPresetOrder:    VisualizerPresetOrder
  visualizerPresetChange:   VisualizerPresetChange
  visualizerPresetTimerMin: number
  batteryVisible:       boolean
  batterySize:          number
  batteryPosition:      TrackPosition
  trackOverlayVisible:  boolean
  trackFontSize:        number
  trackPosition:        TrackPosition
  trackColor:           string
  trackBgColor:         string
  trackBgOpacity:       number
  photoCounterVisible:  boolean
  clockWeatherVisible:    boolean
  clockWeatherPosition:   TrackPosition
  clockWeatherTimeFormat: '12h' | '24h'
  clockWeatherTempUnit:   'celsius' | 'fahrenheit'
  clockWeatherCity:       string
  lyricsVisible:          boolean
  lyricsSize:             number
  lyricsOpacity:          number
  lyricsPosition:         'center' | 'lower-third'
  lyricsSplit:            boolean
  lyricsSplitSide:        'left' | 'right'
}


const TRANSITION_EFFECT_VALUES = ['fade','slide-left','slide-right','slide-up','slide-down','zoom-in','zoom-out','blur','random'] as const
const IMAGE_FIT_VALUES          = ['cover', 'contain'] as const
const TRACK_POSITION_VALUES     = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const
const TIME_FORMAT_VALUES        = ['12h', '24h'] as const
const TEMP_UNIT_VALUES          = ['celsius', 'fahrenheit'] as const
const LYRICS_POSITION_VALUES    = ['center', 'lower-third'] as const
const LYRICS_SIDE_VALUES        = ['left', 'right'] as const

export function readDisplaySettings(): DisplaySettings {
  return {
    toastDurationMs:      safeNum(localStorage.getItem(KEYS.toastDurationMs),      5000),
    songZoom:             safeNum(localStorage.getItem(KEYS.songToastZoom),         1.2),
    volumeZoom:           safeNum(localStorage.getItem(KEYS.volumeToastZoom),       1.7),
    transitionEffect:     safeEnum(localStorage.getItem(KEYS.transitionEffect),     TRANSITION_EFFECT_VALUES, 'random'),
    transitionDurationMs: safeNum(localStorage.getItem(KEYS.transitionDurationMs), 500),
    imageFit:             safeEnum(localStorage.getItem(KEYS.imageFit),             IMAGE_FIT_VALUES,         'contain'),
    visualizerMode:           safeEnum(localStorage.getItem(KEYS.visualizerMode),           VISUALIZER_MODE_VALUES,          'visualizer'),
    visualizerSplitSide:      safeEnum(localStorage.getItem(KEYS.visualizerSplitSide),      VISUALIZER_SIDE_VALUES,          'right'),
    visualizerPresetIndex:    safeNum(localStorage.getItem(KEYS.visualizerPresetIndex),      0),
    visualizerPresetOrder:    safeEnum(localStorage.getItem(KEYS.visualizerPresetOrder),     VISUALIZER_PRESET_ORDER_VALUES,  'shuffle'),
    visualizerPresetChange:   safeEnum(localStorage.getItem(KEYS.visualizerPresetChange),    VISUALIZER_PRESET_CHANGE_VALUES, 'music'),
    visualizerPresetTimerMin: safeNum(localStorage.getItem(KEYS.visualizerPresetTimerMin),   1),
    batteryVisible:       safeBool(localStorage.getItem(KEYS.batteryVisible), false),
    batterySize:          safeNum(localStorage.getItem(KEYS.batterySize),            36),
    batteryPosition:      safeEnum(localStorage.getItem(KEYS.batteryPosition),      TRACK_POSITION_VALUES,    'top-right'),
    trackOverlayVisible:  safeBool(localStorage.getItem(KEYS.trackOverlayVisible), true),
    trackFontSize:        safeNum(localStorage.getItem(KEYS.trackFontSize),         18),
    trackPosition:        safeEnum(localStorage.getItem(KEYS.trackPosition),        TRACK_POSITION_VALUES,    'top-left'),
    trackColor:           localStorage.getItem(KEYS.trackColor) ?? '#ffffff',
    trackBgColor:         localStorage.getItem(KEYS.trackBgColor) ?? '#000000',
    trackBgOpacity:       safeNum(localStorage.getItem(KEYS.trackBgOpacity),        0.5),
    photoCounterVisible:  safeBool(localStorage.getItem(KEYS.photoCounterVisible), true),
    clockWeatherVisible:    safeBool(localStorage.getItem(KEYS.cwVisible), true),
    clockWeatherPosition:   safeEnum(localStorage.getItem(KEYS.cwPosition),         TRACK_POSITION_VALUES,    'bottom-left'),
    clockWeatherTimeFormat: safeEnum(localStorage.getItem(KEYS.cwTimeFormat),      TIME_FORMAT_VALUES,       '24h'),
    clockWeatherTempUnit:   safeEnum(localStorage.getItem(KEYS.cwTempUnit),         TEMP_UNIT_VALUES,         'celsius'),
    clockWeatherCity:       localStorage.getItem(KEYS.cwCity) ?? '',
    lyricsVisible:          safeBool(localStorage.getItem(KEYS.lyricsVisible), false),
    lyricsSize:             safeNum(localStorage.getItem(KEYS.lyricsSize),    32),
    lyricsOpacity:          safeNum(localStorage.getItem(KEYS.lyricsOpacity), 0.9),
    lyricsPosition:         safeEnum(localStorage.getItem(KEYS.lyricsPosition),     LYRICS_POSITION_VALUES,   'lower-third'),
    lyricsSplit:            safeBool(localStorage.getItem(KEYS.lyricsSplit), false),
    lyricsSplitSide:        safeEnum(localStorage.getItem(KEYS.lyricsSplitSide),   LYRICS_SIDE_VALUES,       'right'),
  }
}

const TRANSITION_EFFECTS: { value: TransitionEffect; label: string }[] = [
  { value: 'random',      label: 'Random'      },
  { value: 'fade',        label: 'Fade'        },
  { value: 'slide-left',  label: 'Slide Left'  },
  { value: 'slide-right', label: 'Slide Right' },
  { value: 'slide-up',    label: 'Slide Up'    },
  { value: 'slide-down',  label: 'Slide Down'  },
  { value: 'zoom-in',     label: 'Zoom In'     },
  { value: 'zoom-out',    label: 'Zoom Out'    },
  { value: 'blur',        label: 'Blur'        },
]


// ── Building blocks ───────────────────────────────────────────────────────────

const fullWidth: React.CSSProperties = { width: '100%' }
const unit: React.CSSProperties = { color: THEME.muted, fontSize: 12 }

/** One overlay: header row with icon, name, hotkey and on/off switch; settings below. */
function OverlayCard({ icon, title, hotkey, checked, onToggle, children }: {
  icon:      IconName
  title:     string
  hotkey?:   string
  checked?:  boolean
  onToggle?: (on: boolean) => void
  children?: React.ReactNode
}) {
  const header = (
    <>
      <Icon name={icon} style={{ color: THEME.muted }} />
      <span style={{ flex: 1, fontWeight: 600 }}>{title}</span>
      {hotkey && <Kbd>{hotkey}</Kbd>}
    </>
  )
  return (
    <section className="pd-group" aria-label={title}>
      {onToggle ? (
        <label className="pd-row" style={{ cursor: 'pointer' }}>
          {header}
          <Switch checked={!!checked} onChange={e => onToggle(e.target.checked)} aria-label={`Show ${title.toLowerCase()} on display`} />
        </label>
      ) : (
        <div className="pd-row">{header}</div>
      )}
      {children && (
        <div className="pd-body" style={{ opacity: onToggle && !checked ? 0.55 : 1, transition: 'opacity .15s' }}>
          {children}
        </div>
      )}
    </section>
  )
}

/** Field whose control is a button group, so it must not be a <label>. */
function GroupField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
      <span style={{ fontSize: 11, color: THEME.faint }}>{label}</span>
      {children}
    </div>
  )
}

// ── Component ─────────────────────────────────────────────────────────────────

export type DisplaySettingsSection = 'slideshow' | 'overlays'

interface Props {
  settings: DisplaySettings
  onChange: (s: DisplaySettings) => void
  /** Which groups to render. Defaults to all. */
  sections?: readonly DisplaySettingsSection[]
}

const ALL_SECTIONS: readonly DisplaySettingsSection[] = ['slideshow', 'overlays']

export function DisplaySettingsPanel({ settings, onChange, sections = ALL_SECTIONS }: Props) {
  // The display shows lyrics in a side panel only in Photos mode (see DisplayWindow)
  const lyricsSplitAvailable = settings.visualizerMode === 'photos'
  function set(patch: Partial<DisplaySettings>) {
    onChange({ ...settings, ...patch })
  }

  function n(v: string): number {
    const x = Number(v)
    return isNaN(x) ? 0 : x
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      {/* ── Slideshow look ─────────────────────────────────────────────── */}
      {sections.includes('slideshow') && (
        <section className="pd-group" aria-label="Slideshow look">
          <div className="pd-body">
            <div style={grid2}>
              <Field label="Transition">
                <select value={settings.transitionEffect}
                  onChange={e => set({ transitionEffect: e.target.value as TransitionEffect })}
                  className="pd-input" style={fullWidth}
                >
                  {TRANSITION_EFFECTS.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Transition duration">
                <input type="number" min={0.1} max={5} step={0.1}
                  value={settings.transitionDurationMs / 1000}
                  onChange={e => set({ transitionDurationMs: Math.min(5000, Math.max(100, Math.round(n(e.target.value) * 1000))) })}
                  className="pd-input"
                /> <span style={unit}>s</span>
              </Field>
              <Field label="Image fit">
                <select value={settings.imageFit} onChange={e => set({ imageFit: e.target.value as ImageFit })} className="pd-input" style={fullWidth}>
                  <option value="cover">Fill (crop)</option>
                  <option value="contain">Fit (letterbox)</option>
                </select>
              </Field>
            </div>
          </div>
        </section>
      )}

      {sections.includes('overlays') && (
        <>
          {/* ── Track info ───────────────────────────────────────────── */}
          <OverlayCard icon="music" title="Track info" hotkey="T"
            checked={settings.trackOverlayVisible} onToggle={v => set({ trackOverlayVisible: v })}>
            <div style={grid2}>
              <GroupField label="Position">
                <CornerPicker label="Track info position" value={settings.trackPosition} onChange={trackPosition => set({ trackPosition })} />
              </GroupField>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Field label="Font size">
                  <input type="number" min={10} max={96} step={2}
                    value={settings.trackFontSize}
                    onChange={e => set({ trackFontSize: Math.min(96, Math.max(10, n(e.target.value))) })}
                    className="pd-input"
                  /> <span style={unit}>px</span>
                </Field>
              </div>
              <Field label="Text color">
                <input type="color" value={settings.trackColor} onChange={e => set({ trackColor: e.target.value })} className="pd-input" />
                <span style={{ ...unit, fontSize: 11 }}>{settings.trackColor}</span>
              </Field>
              <Field label="Background color">
                <input type="color" value={settings.trackBgColor} onChange={e => set({ trackBgColor: e.target.value })} className="pd-input" />
                <span style={{ ...unit, fontSize: 11 }}>{settings.trackBgColor}</span>
              </Field>
              <Field label="Background opacity">
                <input type="number" min={0} max={1} step={0.05}
                  value={settings.trackBgOpacity}
                  onChange={e => set({ trackBgOpacity: Math.min(1, Math.max(0, n(e.target.value))) })}
                  className="pd-input"
                />
              </Field>
            </div>
          </OverlayCard>

          {/* ── Lyrics ───────────────────────────────────────────────── */}
          <OverlayCard icon="lyrics" title="Lyrics" hotkey="L"
            checked={settings.lyricsVisible} onToggle={v => set({ lyricsVisible: v })}>
            <div style={grid2}>
              <Field label="Position">
                <select value={settings.lyricsPosition}
                  onChange={e => set({ lyricsPosition: e.target.value as 'center' | 'lower-third' })}
                  className="pd-input" style={fullWidth}>
                  <option value="lower-third">Lower third</option>
                  <option value="center">Center</option>
                </select>
              </Field>
              <Field label="Font size">
                <input type="number" min={16} max={72} step={2}
                  value={settings.lyricsSize}
                  onChange={e => set({ lyricsSize: Math.min(72, Math.max(16, n(e.target.value))) })}
                  className="pd-input"
                /> <span style={unit}>px</span>
              </Field>
              <Field label="Opacity">
                <input type="number" min={0.1} max={1} step={0.05}
                  value={settings.lyricsOpacity}
                  onChange={e => set({ lyricsOpacity: Math.min(1, Math.max(0.1, n(e.target.value))) })}
                  className="pd-input"
                />
              </Field>
              {lyricsSplitAvailable && settings.lyricsSplit && (
                <Field label="Lyrics side">
                  <select value={settings.lyricsSplitSide}
                    onChange={e => set({ lyricsSplitSide: e.target.value as 'left' | 'right' })}
                    className="pd-input" style={fullWidth}>
                    <option value="right">Right</option>
                    <option value="left">Left</option>
                  </select>
                </Field>
              )}
            </div>
            {lyricsSplitAvailable ? (
              <label style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', color: THEME.muted, fontSize: 12 }}>
                <span style={{ flex: 1 }}>Split view (photo + lyrics side by side)</span>
                <Switch checked={settings.lyricsSplit} onChange={e => set({ lyricsSplit: e.target.checked })} />
              </label>
            ) : (
              <Hint>Side-by-side lyrics are available only in Photos mode. With the visualizer on screen, lyrics are shown over it.</Hint>
            )}
          </OverlayCard>

          {/* ── Clock & weather ──────────────────────────────────────── */}
          <OverlayCard icon="clock" title="Clock & weather" hotkey="C"
            checked={settings.clockWeatherVisible} onToggle={v => set({ clockWeatherVisible: v })}>
            <div style={grid2}>
              <GroupField label="Position">
                <CornerPicker label="Clock and weather position" value={settings.clockWeatherPosition} onChange={clockWeatherPosition => set({ clockWeatherPosition })} />
              </GroupField>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Field label="Time format">
                  <select value={settings.clockWeatherTimeFormat}
                    onChange={e => set({ clockWeatherTimeFormat: e.target.value as '12h' | '24h' })}
                    className="pd-input" style={fullWidth}>
                    <option value="24h">24h</option>
                    <option value="12h">12h</option>
                  </select>
                </Field>
              </div>
              <Field label="Temperature">
                <select value={settings.clockWeatherTempUnit}
                  onChange={e => set({ clockWeatherTempUnit: e.target.value as 'celsius' | 'fahrenheit' })}
                  className="pd-input" style={fullWidth}>
                  <option value="celsius">°C</option>
                  <option value="fahrenheit">°F</option>
                </select>
              </Field>
              <Field label="City">
                <input
                  type="text"
                  value={settings.clockWeatherCity}
                  onChange={e => set({ clockWeatherCity: e.target.value })}
                  placeholder="Auto-detect by IP"
                  className="pd-input" style={fullWidth}
                />
              </Field>
            </div>
          </OverlayCard>

          {/* ── Photo counter ────────────────────────────────────────── */}
          <OverlayCard icon="hash" title="Photo counter" hotkey="P"
            checked={settings.photoCounterVisible} onToggle={v => set({ photoCounterVisible: v })} />

          {/* ── Battery ──────────────────────────────────────────────── */}
          <OverlayCard icon="battery" title="Battery" hotkey="B"
            checked={settings.batteryVisible} onToggle={v => set({ batteryVisible: v })}>
            <div style={grid2}>
              <GroupField label="Position">
                <CornerPicker label="Battery position" value={settings.batteryPosition} onChange={batteryPosition => set({ batteryPosition })} />
              </GroupField>
              <Field label="Icon size">
                <input type="number" min={16} max={80} step={2}
                  value={settings.batterySize}
                  onChange={e => set({ batterySize: Math.min(80, Math.max(16, n(e.target.value))) })}
                  className="pd-input"
                /> <span style={unit}>px</span>
              </Field>
            </div>
          </OverlayCard>

          {/* ── Pop-ups (song + volume toasts) ───────────────────────── */}
          <OverlayCard icon="bell" title="Pop-ups">
            <div style={grid2}>
              <Field label="Show for">
                <input type="number" min={1} max={60}
                  value={Math.round(settings.toastDurationMs / 1000)}
                  onChange={e => set({ toastDurationMs: Math.min(60, Math.max(1, n(e.target.value))) * 1000 })}
                  className="pd-input"
                /> <span style={unit}>s</span>
              </Field>
              <Field label="Song pop-up size">
                <input type="number" min={0.5} max={3} step={0.1}
                  value={settings.songZoom}
                  onChange={e => set({ songZoom: Math.min(3, Math.max(0.5, n(e.target.value))) })}
                  className="pd-input"
                /> <span style={unit}>×</span>
              </Field>
              <Field label="Volume pop-up size">
                <input type="number" min={0.5} max={3} step={0.1}
                  value={settings.volumeZoom}
                  onChange={e => set({ volumeZoom: Math.min(3, Math.max(0.5, n(e.target.value))) })}
                  className="pd-input"
                /> <span style={unit}>×</span>
              </Field>
            </div>
          </OverlayCard>
        </>
      )}
    </div>
  )
}
