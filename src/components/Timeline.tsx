import { useState, type ReactNode } from 'react'
import { Markdown } from './Markdown'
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
  // onAction dispatches a chosen action, with the entry, the chosen choice, and
  // the note (only when the action is in noteActions).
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
  onAction,
  renderBody,
}: {
  entry: TimelineEntry
  actionable: boolean
  busy: boolean
  noteActions: string[]
  noteAriaLabel: string
  notePlaceholder: string
  onAction?: TimelineProps['onAction']
  renderBody?: TimelineProps['renderBody']
}) {
  const [note, setNote] = useState('')
  const choices = entry.choices ?? []
  const showChoices = actionable && choices.length > 0
  const wantsNote = actionable && choices.some((c) => c.action != null && noteActions.includes(c.action))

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
          {choices.map((c, i) => (
            <button
              key={i}
              className={`${styles.btn} wc-tile-btn${c.action ? '' : ' wc-tile-btn--plain'}`}
              disabled={busy}
              onClick={() =>
                onAction?.(c.action ?? '', {
                  entry,
                  choice: c,
                  note: c.action != null && noteActions.includes(c.action) ? note : undefined,
                })
              }
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
