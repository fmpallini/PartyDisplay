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

  it('stops double-clicks from reaching the window behind it', () => {
    const parentDblClick = vi.fn()
    render(
      <div onDoubleClick={parentDblClick}>
        <HotkeyOverlay onClose={() => {}} />
      </div>,
    )
    fireEvent.doubleClick(screen.getByRole('dialog'))
    expect(parentDblClick).not.toHaveBeenCalled()
  })
})
