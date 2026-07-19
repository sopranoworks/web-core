import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Timeline, type TimelineEntry } from './Timeline'

// Markdown pulls in react-markdown + the mermaid-loading MermaidDiagram; this is a
// presentational-logic test, so stub it to a plain passthrough (same discipline as
// AuthGate.test mocking wsClient).
vi.mock('./Markdown', () => ({
  Markdown: ({ content }: { content: string }) => <div data-testid="md">{content}</div>,
}))

const entries: TimelineEntry[] = [
  { seq: 1, kind: 'message', actor: 'operator', at: '2026-07-19T01:00:00Z', body: 'ALPHA hello' },
  {
    seq: 2,
    kind: 'response',
    actor: 'handler',
    at: '2026-07-19T02:00:00Z',
    body: 'BRAVO plan',
    choices: [
      { label: 'CONFIRM', action: 'confirm_merge' },
      { label: 'REJECT AND RETRY', action: 'reject_retry' },
      { label: 'plain answer' },
    ],
  },
  { seq: 3, kind: 'button_press', actor: 'operator', at: '2026-07-19T03:00:00Z', selected: 'CONFIRM', note: 'go ahead' },
  { seq: 4, kind: 'event', actor: 'gitcote', at: '2026-07-19T04:00:00Z', body: 'PR #4 merged', class: 'ok' },
]

describe('Timeline', () => {
  it('renders the empty state when there are no entries', () => {
    render(<Timeline entries={[]} emptyLabel="Timeline is empty." />)
    expect(screen.getByText('Timeline is empty.')).toBeInTheDocument()
  })

  it('renders one tile per entry, with kind class, data-kind, actor and body', () => {
    const { container } = render(<Timeline entries={entries} />)
    expect(container.querySelectorAll('.wc-tile')).toHaveLength(4)
    // stable kind hook is what a consumer (and E2E) selects on
    expect(container.querySelector('.wc-tile--event')).not.toBeNull()
    expect(container.querySelector('[data-kind="event"]')).not.toBeNull()
    expect(screen.getByText('ALPHA hello')).toBeInTheDocument()
    expect(screen.getByText('PR #4 merged')).toBeInTheDocument()
    expect(screen.getByText('handler')).toBeInTheDocument() // actor rendered
    expect(screen.getAllByText('operator')).toHaveLength(2) // two entries by operator
    // a consumer-defined class becomes a stable hook + data-class
    expect(container.querySelector('.wc-tile--class-ok')).not.toBeNull()
    expect(container.querySelector('[data-class="ok"]')).not.toBeNull()
  })

  it('renders a prior selection (button_press) with its note', () => {
    render(<Timeline entries={entries} />)
    expect(screen.getByText('[CONFIRM]')).toBeInTheDocument()
    expect(screen.getByText(/go ahead/)).toBeInTheDocument()
  })

  it('hides choice buttons when not actionable', () => {
    render(<Timeline entries={entries} actionable={false} />)
    expect(screen.queryByRole('button', { name: 'CONFIRM' })).toBeNull()
  })

  it('renders choice buttons when actionable and dispatches onAction with entry + choice', async () => {
    const onAction = vi.fn()
    render(<Timeline entries={entries} actionable onAction={onAction} />)
    await userEvent.click(screen.getByRole('button', { name: 'CONFIRM' }))
    expect(onAction).toHaveBeenCalledTimes(1)
    const [action, ctx] = onAction.mock.calls[0]
    expect(action).toBe('confirm_merge')
    expect(ctx.entry.seq).toBe(2)
    expect(ctx.choice.label).toBe('CONFIRM')
    expect(ctx.note).toBeUndefined() // confirm_merge is not a note action
  })

  it('collects a note for a noteAction and passes it on dispatch', async () => {
    const onAction = vi.fn()
    render(
      <Timeline
        entries={entries}
        actionable
        noteActions={['reject_retry']}
        noteAriaLabel="retry reason"
        onAction={onAction}
      />,
    )
    const ta = screen.getByLabelText('retry reason')
    await userEvent.type(ta, 'needs tests')
    await userEvent.click(screen.getByRole('button', { name: 'REJECT AND RETRY' }))
    const [action, ctx] = onAction.mock.calls[0]
    expect(action).toBe('reject_retry')
    expect(ctx.note).toBe('needs tests')
  })

  it('does not show a note field when no offered action is a noteAction', () => {
    render(<Timeline entries={entries} actionable noteActions={['some_other_action']} />)
    expect(screen.queryByLabelText('note')).toBeNull()
  })
})
