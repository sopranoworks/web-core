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

  // --- dedicated reply button (design: response tile has a free-text reply) ------

  it('a quick choice with an empty note still dispatches immediately with no note, even when a reply affordance is present', async () => {
    const onAction = vi.fn()
    render(
      <Timeline
        entries={entries}
        actionable
        replyAction="reply"
        replyLabel="Reply"
        replyKinds={['response']}
        noteAriaLabel="reply note"
        onAction={onAction}
      />,
    )
    // Do NOT touch the note field; click a quick choice.
    await userEvent.click(screen.getByRole('button', { name: 'CONFIRM' }))
    const [action, ctx] = onAction.mock.calls[0]
    expect(action).toBe('confirm_merge')
    expect(ctx.note).toBeUndefined() // immediate quick-dispatch, no note (must not regress)
  })

  it('the dedicated reply button dispatches replyAction with the note, without clicking any choice', async () => {
    const onAction = vi.fn()
    render(
      <Timeline
        entries={entries}
        actionable
        replyAction="reply"
        replyLabel="Reply"
        replyKinds={['response']}
        noteAriaLabel="reply note"
        onAction={onAction}
      />,
    )
    const reply = screen.getByRole('button', { name: 'Reply' })
    expect(reply).toBeDisabled() // empty note → nothing to reply
    await userEvent.type(screen.getByLabelText('reply note'), 'here is my free-text answer')
    expect(reply).toBeEnabled()
    await userEvent.click(reply)
    expect(onAction).toHaveBeenCalledTimes(1)
    const [action, ctx] = onAction.mock.calls[0]
    expect(action).toBe('reply')
    expect(ctx.choice.action).toBe('reply') // a synthetic reply choice, not a workflow verb
    expect(ctx.note).toBe('here is my free-text answer')
  })

  it('persists an unsent note as a draft across remount when draftKeyPrefix is set', async () => {
    localStorage.clear()
    const props = {
      entries,
      actionable: true,
      replyAction: 'reply',
      replyKinds: ['response'],
      noteAriaLabel: 'reply note',
      draftKeyPrefix: 'order:ns/proj/ORD-1',
    }
    const { unmount } = render(<Timeline {...props} />)
    await userEvent.type(screen.getByLabelText('reply note'), 'draft that must survive')
    // localStorage now holds the draft keyed by prefix + tile seq.
    expect(localStorage.getItem('wc-draft:order:ns/proj/ORD-1:note:2')).toBe('draft that must survive')
    unmount() // simulate reload / navigation away
    render(<Timeline {...props} />)
    expect(screen.getByLabelText('reply note')).toHaveValue('draft that must survive')
  })

  it('clears the persisted draft after the reply is sent', async () => {
    localStorage.clear()
    const onAction = vi.fn()
    render(
      <Timeline
        entries={entries}
        actionable
        replyAction="reply"
        replyLabel="Reply"
        replyKinds={['response']}
        noteAriaLabel="reply note"
        draftKeyPrefix="order:ns/proj/ORD-2"
        onAction={onAction}
      />,
    )
    await userEvent.type(screen.getByLabelText('reply note'), 'send then clear')
    expect(localStorage.getItem('wc-draft:order:ns/proj/ORD-2:note:2')).toBe('send then clear')
    await userEvent.click(screen.getByRole('button', { name: 'Reply' }))
    expect(localStorage.getItem('wc-draft:order:ns/proj/ORD-2:note:2')).toBeNull()
    expect(screen.getByLabelText('reply note')).toHaveValue('')
  })

  it('force-renders live choices for alwaysActionableKinds even when not actionable (RE-Open button_tile)', async () => {
    const onAction = vi.fn()
    const reopenEntry: TimelineEntry[] = [
      { seq: 9, kind: 'button_tile', actor: 'rohrpost', body: 'Closed.', choices: [{ label: 'RE-Open', action: 'reopen' }] },
    ]
    render(
      <Timeline entries={reopenEntry} actionable={false} alwaysActionableKinds={['button_tile']} onAction={onAction} />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'RE-Open' }))
    expect(onAction).toHaveBeenCalledWith('reopen', expect.objectContaining({ entry: expect.objectContaining({ seq: 9 }) }))
  })
})
