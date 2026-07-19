import { type ReactNode } from 'react'
import { Markdown } from './Markdown'
import { useLocalDraft } from '../lib/useLocalDraft'
import styles from './Timeline.module.css'

export { styles as timelineStyles }

// Timeline is a generic, backend-agnostic, props-driven pane that renders a
// sequence of accumulated-history entries as tiles. Its entry shape mirrors the
// already-shared pkg/agent/history.Entry fields (kind/actor/at/body/choices/
// selected/note/class), so any consumer that already keeps such a history (today:
// an order timeline; plausibly a future PR confirm-stage history view) can
// render it without a bespoke reimplementation. It is presentational only — like
// Markdown/DiffView — with a single `onAction` seam for choice dispatch. It knows
// nothing about routing, data-fetching, or any consumer's domain verbs.

// TimelineChoice is one labeled option a tile offers (a button). Action is the
// consumer-defined verb dispatched via onAction — opaque to this component (mirrors
// history.Choice{Label,Action}).
export interface TimelineChoice {
  label: string
  action?: string
}

// TimelineEntry is one tile's data — the UI-relevant subset of history.Entry.
export interface TimelineEntry {
  seq: number
  kind: string
  actor?: string
  at?: string
  body?: string
  // choices this tile offers (rendered as buttons when the pane is actionable).
  choices?: TimelineChoice[]
  // selected records a choice already made (e.g. a button that was pressed).
  selected?: string
  // note is free text accompanying a selection (or a standalone annotation).
  note?: string
  // class is a consumer-defined visual/semantic classification (surfaced as a
  // `wc-tile--class-<class>` hook + `data-class` for consumer theming).
  class?: string
}

export interface TimelineProps {
  entries: TimelineEntry[]
  // actionable gates whether a tile's choices are rendered as live buttons.
  // Historical/terminal timelines pass false to render read-only.
  actionable?: boolean
  // busy disables the choice buttons (e.g. while a dispatch is in flight).
  busy?: boolean
  emptyLabel?: string
  // noteActions: choice actions that should collect a free-text note before
  // dispatch (a note textarea appears on any tile offering such a choice, and its
  // value is passed to onAction for that choice). Generalizes the order timeline's
  // "reason for REJECT AND RETRY" field without hard-coding the verb.
  noteActions?: string[]
  noteAriaLabel?: string
  notePlaceholder?: string
  // replyAction, when set, adds a dedicated "reply with this note" button beside
  // the note field on tiles whose kind is in replyKinds — a send action distinct
  // from clicking one of the offered choices (the design overview's response tile
  // has a free-text answer sent via its own reply button, parallel to the quick
  // choice buttons and not tied to any specific choice verb). Clicking it dispatches
  // onAction(replyAction, {entry, choice:{label:replyLabel, action:replyAction},
  // note}). The quick choice buttons keep their immediate, no-note dispatch.
  replyAction?: string
  replyLabel?: string
  // replyKinds: entry kinds that get the note+reply affordance (default none). The
  // design attaches the free-text answer to the response tile, so an order timeline passes
  // ['response'].
  replyKinds?: string[]
  // alwaysActionableKinds: kinds whose choices render live even when actionable is
  // false. For a RE-Open button_tile at the end of a CLOSED (terminal,
  // non-actionable) timeline — the design's button-tile must still be clickable.
  alwaysActionableKinds?: string[]
  // draftKeyPrefix, when set, persists each tile's unsent note to localStorage
  // under `${draftKeyPrefix}:note:${seq}` so it survives a reload / navigation
  // (the design's draft-save for the free-text answer). Omit for ephemeral notes.
  draftKeyPrefix?: string
  // onAction dispatches a chosen action, with the entry, the chosen choice, and
  // the note (only when the action is in noteActions, or for the dedicated reply).
  onAction?: (action: string, ctx: { entry: TimelineEntry; choice: TimelineChoice; note?: string }) => void
  // renderBody overrides body rendering (default: web-core Markdown).
  renderBody?: (body: string, entry: TimelineEntry) => ReactNode
}

export function Timeline({
  entries,
  actionable = false,
  busy = false,
  emptyLabel = 'No entries yet.',
  noteActions = [],
  noteAriaLabel = 'note',
  notePlaceholder = 'Add a note…',
  replyAction,
  replyLabel = 'Reply',
  replyKinds = [],
  alwaysActionableKinds = [],
  draftKeyPrefix,
  onAction,
  renderBody,
}: TimelineProps) {
  if (entries.length === 0) {
    return <div className={`${styles.empty} wc-timeline-empty`}>{emptyLabel}</div>
  }
  return (
    <div className={`${styles.timeline} wc-timeline`}>
      {entries.map((e) => (
        <TileCard
          key={e.seq}
          entry={e}
          actionable={actionable}
          busy={busy}
          noteActions={noteActions}
          noteAriaLabel={noteAriaLabel}
          notePlaceholder={notePlaceholder}
          replyAction={replyAction}
          replyLabel={replyLabel}
          replyKinds={replyKinds}
          alwaysActionableKinds={alwaysActionableKinds}
          draftKeyPrefix={draftKeyPrefix}
          onAction={onAction}
          renderBody={renderBody}
        />
      ))}
    </div>
  )
}

function TileCard({
  entry,
  actionable,
  busy,
  noteActions,
  noteAriaLabel,
  notePlaceholder,
  replyAction,
  replyLabel,
  replyKinds,
  alwaysActionableKinds,
  draftKeyPrefix,
  onAction,
  renderBody,
}: {
  entry: TimelineEntry
  actionable: boolean
  busy: boolean
  noteActions: string[]
  noteAriaLabel: string
  notePlaceholder: string
  replyAction?: string
  replyLabel: string
  replyKinds: string[]
  alwaysActionableKinds: string[]
  draftKeyPrefix?: string
  onAction?: TimelineProps['onAction']
  renderBody?: TimelineProps['renderBody']
}) {
  const choices = entry.choices ?? []
  // Choices render live when the pane is actionable OR this kind is force-actionable
  // (the RE-Open button_tile on a terminal timeline).
  const choicesLive = actionable || alwaysActionableKinds.includes(entry.kind)
  const showChoices = choicesLive && choices.length > 0
  // A dedicated reply is offered only on an actionable tile of a reply-kind that has
  // choices (the design's response tile with a free-text answer alongside its buttons).
  const canReply = replyAction != null && actionable && replyKinds.includes(entry.kind) && choices.length > 0
  const hasNoteChoice = choices.some((c) => c.action != null && noteActions.includes(c.action))
  const wantsNote = showChoices && (canReply || hasNoteChoice)

  // The note persists as a draft (localStorage) when draftKeyPrefix is set, so an
  // unsent note survives reload/navigation; otherwise it is plain in-memory state.
  const [note, setNote, clearNote] = useLocalDraft(
    draftKeyPrefix != null && wantsNote ? `${draftKeyPrefix}:note:${entry.seq}` : null,
  )

  const kindClass = `wc-tile--${entry.kind}`
  const classHook = entry.class ? ` wc-tile--class-${entry.class}` : ''

  return (
    <div
      className={`${styles.tile} wc-tile ${kindClass}${classHook}`}
      data-kind={entry.kind}
      data-class={entry.class || undefined}
    >
      <div className={`${styles.head} wc-tile-head`}>
        {entry.actor && <span className={`${styles.actor} wc-tile-actor`}>{entry.actor}</span>}
        <span className="wc-tile-kind">{entry.kind}</span>
        {entry.at && <span className="wc-tile-at">{entry.at}</span>}
      </div>

      {entry.body != null && entry.body !== '' && (
        <div className={`${styles.body} wc-tile-body`}>
          {renderBody ? renderBody(entry.body, entry) : <Markdown content={entry.body} />}
        </div>
      )}

      {entry.selected && (
        <div className={`${styles.selection} wc-tile-selection`}>
          <span className="wc-tile-selected">[{entry.selected}]</span>
          {entry.note && <span className="wc-tile-note-text"> — {entry.note}</span>}
        </div>
      )}

      {wantsNote && (
        <textarea
          className={`${styles.note} wc-tile-note`}
          aria-label={noteAriaLabel}
          placeholder={notePlaceholder}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      )}

      {showChoices && (
        <div className={`${styles.buttons} wc-tile-buttons`}>
          {choices.map((c, i) => {
            const attachesNote = c.action != null && noteActions.includes(c.action)
            return (
              <button
                key={i}
                className={`${styles.btn} wc-tile-btn${c.action ? '' : ' wc-tile-btn--plain'}`}
                disabled={busy}
                onClick={() => {
                  onAction?.(c.action ?? '', { entry, choice: c, note: attachesNote ? note : undefined })
                  if (attachesNote) clearNote()
                }}
              >
                {c.label}
              </button>
            )
          })}
          {/* Dedicated reply: sends the free-text note as a reply, distinct from
              the quick choice buttons above (which dispatch immediately, no note). */}
          {canReply && (
            <button
              className={`${styles.btn} wc-tile-btn wc-tile-btn--reply`}
              disabled={busy || note.trim() === ''}
              onClick={() => {
                onAction?.(replyAction!, {
                  entry,
                  choice: { label: replyLabel, action: replyAction },
                  note,
                })
                clearNote()
              }}
            >
              {replyLabel}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
