import { describe, it, expect, vi, beforeEach } from 'vitest'

const request = vi.fn()
vi.mock('./wsClient', () => ({
  wsClient: () => ({ request }),
}))

import { analyzeScope, completeScope, scopeFromGrants } from './scope'

beforeEach(() => request.mockReset())

// The page keeps no scope grammar: every question about a scope string is a message to the
// server, and the page shows what comes back.
describe('scope questions go to the server', () => {
  it('analyzeScope sends SCOPE_ANALYZE with the text exactly as typed', async () => {
    request.mockResolvedValue({ valid: true, levels: [] })
    await analyzeScope('*:rw')
    expect(request).toHaveBeenCalledWith('SCOPE_ANALYZE', { scope: '*:rw' })
  })

  it('analyzeScope returns the server\'s refusal as the server wrote it', async () => {
    request.mockResolvedValue({ valid: false, error: 'scope ":rw" is not valid', levels: [] })
    const a = await analyzeScope(':rw')
    expect(a.valid).toBe(false)
    expect(a.error).toBe('scope ":rw" is not valid')
  })

  it('scopeFromGrants sends the edited grants and no text', async () => {
    request.mockResolvedValue({ valid: true, canonical: 'namespace:docs:rw', levels: [] })
    const grants = [{ target: 'docs', level: 'rw' }]
    await scopeFromGrants(grants)
    expect(request).toHaveBeenCalledWith('SCOPE_ANALYZE', { scope: '', grants })
  })

  it('completeScope sends SCOPE_COMPLETE with the text and the caret', async () => {
    request.mockResolvedValue({ start: 0, end: 3, suggestions: [] })
    await completeScope('doc', 3)
    expect(request).toHaveBeenCalledWith('SCOPE_COMPLETE', { text: 'doc', cursor: 3 })
  })
})
