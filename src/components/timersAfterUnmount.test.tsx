import { fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('../lib/scope', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/scope')>()
  return { ...actual, completeScope: vi.fn(() => new Promise<never>(() => {})) }
})

import { ScopeInput } from './ScopeInput'
import { ToastProvider, useToast } from '../lib/toast'
import { sourceTimersPending } from '../test/sourceTimers'

// Each case first sees the timer pending while the component is there: without that, an empty
// list after the unmount would say nothing.
describe('a timer started from an event is cancelled when its component is unmounted', () => {
  it("ScopeInput: the blur's delayed close", () => {
    const { unmount } = render(
      <QueryClientProvider client={new QueryClient()}>
        <ScopeInput value="" onChange={() => {}} data-testid="scope" />
      </QueryClientProvider>,
    )
    fireEvent.focus(screen.getByTestId('scope'))
    fireEvent.blur(screen.getByTestId('scope'))
    expect(sourceTimersPending()).toEqual([expect.stringMatching(/^setTimeout from /)])
    unmount()
    expect(sourceTimersPending()).toEqual([])
  })

  function Adds() {
    const { add } = useToast()
    return <button onClick={() => add({ kind: 'info', message: 'said' } as never)}>add</button>
  }

  it("ToastProvider: a toast's auto-dismissal", () => {
    const { unmount } = render(
      <ToastProvider>
        <Adds />
      </ToastProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'add' }))
    expect(sourceTimersPending()).toEqual([expect.stringMatching(/^setTimeout from /)])
    unmount()
    expect(sourceTimersPending()).toEqual([])
  })
})
