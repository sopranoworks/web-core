import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('../lib/scope', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/scope')>()
  return {
    ...actual,
    completeScope: vi.fn(async () => ({ start: 0, end: 0, suggestions: [{ label: 'offered', replacement: 'offered' }] })),
  }
})

import { ScopeInput } from './ScopeInput'

// jsdom has no layout to scroll.
Element.prototype.scrollIntoView = () => {}

// The close that leaving the field puts off is called off by coming back to it.
describe('ScopeInput', () => {
  const pastTheClose = () => act(() => new Promise<void>((r) => setTimeout(r, 400)))

  function field() {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ScopeInput value="" onChange={() => {}} data-testid="scope" />
      </QueryClientProvider>,
    )
    return screen.getByTestId('scope')
  }

  it('keeps the list of a field that was returned to', async () => {
    const input = field()
    fireEvent.focus(input)
    await screen.findByRole('listbox')
    fireEvent.blur(input)
    fireEvent.focus(input)
    await pastTheClose()
    expect(screen.getByRole('listbox')).toBeInTheDocument()
  })

  it('closes the list of a field that was left', async () => {
    const input = field()
    fireEvent.focus(input)
    await screen.findByRole('listbox')
    fireEvent.blur(input)
    await pastTheClose()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('closes it once after leaving, returning and leaving again', async () => {
    const input = field()
    fireEvent.focus(input)
    await screen.findByRole('listbox')
    fireEvent.blur(input)
    fireEvent.focus(input)
    fireEvent.blur(input)
    await pastTheClose()
    expect(screen.queryByRole('listbox')).toBeNull()
  })
})
