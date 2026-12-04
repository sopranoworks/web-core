import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ToastProvider, useToast } from '../lib/toast'
import { AdminProvider } from '../lib/admin'

vi.mock('../lib/oauthOps', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/oauthOps')>()
  return {
    ...actual,
    listConnections: vi.fn(async () => []),
    issueSelfToken: vi.fn(async () => ({ access_token: 'minted-value', access_expiry: '2026-06-06T13:00:00Z' })),
  }
})
vi.mock('../lib/scope', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/scope')>()),
  analyzeScope: vi.fn(async () => ({ valid: true, levels: [], missing: [] })),
  completeScope: vi.fn(() => new Promise<never>(() => {})),
}))
vi.mock('../lib/domainOps', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/domainOps')>()
  return { ...actual, listDomains: vi.fn(async () => []) }
})
vi.mock('../lib/confidentialOps', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/confidentialOps')>()
  return { ...actual, listConfidentialClients: vi.fn(async () => []) }
})
vi.mock('../lib/serverInfoOps', () => ({
  getServerNetworkInfo: vi.fn(async () => [
    { label: 'MCP', protocol: 'http', listen_address: ':1', external_url: 'https://shoka.example/mcp', status: 'active' },
  ]),
}))
vi.mock('@tanstack/react-router', () => ({
  useParams: () => ({ namespace: 'ns', project: 'proj', _splat: 'doc.md' }),
  useSearch: () => ({}),
  useElementScrollRestoration: () => undefined,
}))
vi.mock('../lib/queries', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/queries')>()),
  useFileQuery: () => ({ data: undefined, isError: false }),
  useTreeQuery: () => ({ data: undefined }),
}))

import { ConnectionsPage } from './ConnectionsPage'
import { ServerInfoPage } from './ServerInfoPage'
import { BlobPage } from './BlobPage'
import { sourceTimersPending } from '../test/sourceTimers'

// What the shell would show.
function Said() {
  return <ul>{useToast().toasts.map((t) => <li key={t.id}>{t.text}</li>)}</ul>
}

function renderWithin(page: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <ToastProvider>
        <AdminProvider value={true}>{page}</AdminProvider>
        <Said />
      </ToastProvider>
    </QueryClientProvider>,
  )
}

function clipboardIs(writeText: ((t: string) => Promise<void>) | undefined) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: writeText && { writeText } })
}

afterEach(() => clipboardIs(undefined))

// The textarea the fallback selects is gone again by the time anything is said: where the copy
// answered false, nothing is selected and nothing was copied.
describe('a copy that failed says so, and claims no selection', () => {
  for (const [how, writeText] of [
    ['with no clipboard', undefined],
    ['with a clipboard that refuses', () => Promise.reject(new Error('denied'))],
  ] as const) {
    it(how, async () => {
      clipboardIs(writeText)
      document.execCommand = vi.fn(() => false)
      renderWithin(<ConnectionsPage />)
      await screen.findByText('No self-issued tokens.')
      fireEvent.click(screen.getByRole('button', { name: 'Generate a token for the CLI' }))
      fireEvent.click(await screen.findByRole('button', { name: 'Copy token' }))
      expect(await screen.findByText(/could not copy/i)).toBeInTheDocument()
      expect(screen.queryByText(/selected/i)).toBeNull()
      expect(screen.getByRole('button', { name: 'Copy token' })).toHaveTextContent(/^Copy$/)
    })
  }
})

// A copy answered after its button is gone starts no timer.
describe('a copy button starts no timer once it is gone', () => {
  for (const [name, page, button] of [
    ['on the server information page', <ServerInfoPage />, 'copy-url-button'],
    ['on a file page', <BlobPage />, 'copy-path-button'],
  ] as const) {
    it(name, async () => {
      let answer: () => void = () => {}
      const writeText = vi.fn(() => new Promise<void>((resolve) => { answer = resolve }))
      clipboardIs(writeText)
      const { unmount } = renderWithin(page)
      fireEvent.click(await screen.findByTestId(button))
      await waitFor(() => expect(writeText).toHaveBeenCalled())
      unmount()
      await act(async () => answer())
      expect(sourceTimersPending()).toEqual([])
    })

    it(`${name}, while it is there it goes back to offering the copy`, async () => {
      clipboardIs(async () => {})
      renderWithin(page)
      const b = await screen.findByTestId(button)
      const before = b.innerHTML
      await act(async () => { fireEvent.click(b) })
      expect(b.innerHTML).not.toBe(before)
      await waitFor(() => expect(b.innerHTML).toBe(before), { timeout: 4000 })
    })
  }
})
