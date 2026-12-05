import { describe, it, expect, vi, beforeEach } from 'vitest'
import userEvent from '@testing-library/user-event'
import { act, waitFor } from '@testing-library/react'
import { listen } from '@tauri-apps/api/event'
import { render, screen } from '../helpers/render'
import ControlPanel from '../../windows/control/ControlPanel'
import { KEYS } from '../../lib/storage-keys'

// The display-window hook talks to the native window manager; it has its own tests.
vi.mock('../../hooks/useDisplayWindow')
import { useDisplayWindow } from '../../hooks/useDisplayWindow'

describe('ControlPanel', () => {
  beforeEach(() => {
    localStorage.clear()
    // jsdom has no media playback; the local player pauses its <audio> on mount.
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    vi.mocked(useDisplayWindow).mockReturnValue({
      monitors: [{ name: 'Monitor 1', x: 0, y: 0, width: 1920, height: 1080, is_primary: true }],
      isOpen: false,
      selectedMonitor: 'Monitor 1',
      fullscreen: false,
      error: null,
      selectMonitor: vi.fn(),
      setFullscreen: vi.fn(),
      openWindow: vi.fn().mockResolvedValue(undefined),
      closeWindow: vi.fn().mockResolvedValue(undefined),
    })
  })

  it('renders every tab without crashing and remembers the last one', async () => {
    render(<ControlPanel />)

    // Music tab is the default and shows the full player + source picker
    expect(screen.getByRole('radiogroup', { name: 'Music source' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Photos' }))
    expect(screen.getByRole('radiogroup', { name: 'Photo source' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Visuals' }))
    expect(screen.getByRole('radiogroup', { name: 'When presets change' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Overlays' }))
    expect(screen.getByRole('checkbox', { name: /show track info/i })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Remote' }))
    expect(screen.getByRole('checkbox', { name: 'Phone remote' })).toBeInTheDocument()

    expect(localStorage.getItem(KEYS.controlTab)).toBe('remote')
  })

  it('keeps the display dock visible on every tab', async () => {
    render(<ControlPanel />)
    for (const tab of ['Music', 'Photos', 'Visuals', 'Overlays', 'Remote']) {
      await userEvent.click(screen.getByRole('button', { name: tab }))
      expect(screen.getByRole('radiogroup', { name: 'What the display shows' })).toBeInTheDocument()
      expect(screen.getByText('Open Display')).toBeInTheDocument()
    }
  })

  it('lists External first and names the app being captured', async () => {
    let onTrack: ((e: { payload: unknown }) => void) | undefined
    vi.mocked(listen).mockImplementation(async (event: string, cb: any) => {
      if (event === 'smtc-track-changed') onTrack = cb
      return () => {}
    })
    render(<ControlPanel />)

    expect(screen.getAllByRole('radio').map(r => r.closest('label')?.textContent)[0]).toBe('External')
    expect(screen.getByText('Waiting for music')).toBeInTheDocument()

    await waitFor(() => expect(onTrack).toBeDefined())
    act(() => onTrack!({ payload: { id: 'a:b', name: 'Song', artists: 'Band', albumArt: '', duration: 200000, positionMs: 0, isPlaying: true, source: 'Google Chrome' } }))
    expect(await screen.findByText('Playing from Google Chrome')).toBeInTheDocument()
  })

  it('switching the on-screen mode updates the selected option', async () => {
    render(<ControlPanel />)
    const split = screen.getByRole('radio', { name: 'Split' })
    await userEvent.click(split)
    expect(split).toBeChecked()
    expect(localStorage.getItem(KEYS.visualizerMode)).toBe('split')
  })
})
