import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { HotkeyOverlay } from '../../components/HotkeyOverlay'
import { HOTKEYS } from '../../lib/hotkeys'

describe('HotkeyOverlay', () => {
  it('renders as an accessible dialog listing every hotkey', () => {
    render(<HotkeyOverlay onClose={() => {}} />)
    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeTruthy()
    for (const { key, action } of HOTKEYS) {
      expect(screen.getByText(key)).toBeTruthy()
      expect(screen.getAllByText(action).length).toBeGreaterThan(0)
    }
  })

  it('calls onClose when clicked', () => {
    const onClose = vi.fn()
    render(<HotkeyOverlay onClose={onClose} />)
    fireEvent.click(screen.getByRole('dialog'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes on Esc without letting the key reach document listeners', () => {
    const onClose = vi.fn()
    const docKeydown = vi.fn()
    document.addEventListener('keydown', docKeydown)
    render(<HotkeyOverlay onClose={onClose} />)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(docKeydown).not.toHaveBeenCalled()
    document.removeEventListener('keydown', docKeydown)
  })

  it('ignores other keys', () => {
    const onClose = vi.fn()
    render(<HotkeyOverlay onClose={onClose} />)
    fireEvent.keyDown(document, { key: 'm' })
    expect(onClose).not.toHaveBeenCalled()
  })
})
