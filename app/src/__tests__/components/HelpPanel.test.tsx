import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { open } from '@tauri-apps/plugin-shell'
import { HelpPanel } from '../../components/HelpPanel'
import { HOTKEYS } from '../../lib/hotkeys'

vi.mock('@tauri-apps/api/app', () => ({ getVersion: vi.fn().mockResolvedValue('1.0.0') }))

describe('HelpPanel', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the version and every hotkey', async () => {
    render(<HelpPanel onClose={vi.fn()} />)
    expect(await screen.findByText('v1.0.0')).toBeInTheDocument()
    for (const { action } of HOTKEYS) expect(screen.getAllByText(action).length).toBeGreaterThan(0)
  })

  it('closes from the close button and from Esc', async () => {
    const onClose = vi.fn()
    render(<HelpPanel onClose={onClose} />)
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('expands the credits and opens a project link', async () => {
    render(<HelpPanel onClose={vi.fn()} />)
    expect(screen.queryByText('Butterchurn')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /built with/i }))
    await userEvent.click(screen.getByText('Butterchurn'))
    expect(open).toHaveBeenCalledWith('https://github.com/jberg/butterchurn')
  })
})
