import { useState, useRef, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { completeScope, type ScopeCompletion, type ScopeIssue } from '../lib/scope'
import { useTimeouts } from '../lib/useTimeouts'
import styles from './ScopeInput.module.css'
import dialogStyles from './ConfirmDialog.module.css'

interface ScopeInputProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  placeholder?: string
  className?: string
  'data-testid'?: string
}

export function ScopeInput(props: ScopeInputProps) {
  const { value, onChange, disabled, placeholder, className, 'data-testid': testId } = props
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const later = useTimeouts()
  // The close that leaving the field puts off, until coming back calls it off.
  const callOffClose = useRef<() => void>(() => {})

  // What can follow what is typed is the server's answer: the page does not know the grammar.
  const completions = useQuery({
    queryKey: ['scope-complete', value, cursor],
    queryFn: () => completeScope(value, cursor),
    enabled: open && !disabled,
    placeholderData: (prev) => prev,
  })
  const seg = { start: completions.data?.start ?? 0, end: completions.data?.end ?? value.length }
  const suggestions: ScopeCompletion[] = open && !disabled ? (completions.data?.suggestions ?? []) : []
  const safeActive = Math.min(active, Math.max(0, suggestions.length - 1))

  const accept = (s: ScopeCompletion) => {
    const before = value.slice(0, seg.start)
    const after = value.slice(seg.end)
    const sp = seg.start > 0 && !before.endsWith(' ') ? ' ' : ''
    const next = before + sp + s.replacement + after
    onChange(next)
    setOpen(true)
    setActive(0)
    requestAnimationFrame(() => {
      const pos = (before + sp + s.replacement).length
      inputRef.current?.setSelectionRange(pos, pos)
      setCursor(pos)
    })
  }

  useEffect(() => {
    if (listRef.current && suggestions.length > 0) {
      const el = listRef.current.children[safeActive] as HTMLElement
      el?.scrollIntoView({ block: 'nearest' })
    }
  }, [safeActive, suggestions.length])

  return (
    <div className={styles.wrapper}>
      <input
        ref={inputRef}
        className={className}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        data-testid={testId}
        autoComplete="off"
        onChange={e => {
          onChange(e.target.value)
          setCursor(e.target.selectionStart ?? 0)
          setOpen(true)
          setActive(0)
        }}
        onFocus={() => { callOffClose.current(); setCursor(inputRef.current?.selectionStart ?? 0); setOpen(true) }}
        onBlur={() => { callOffClose.current(); callOffClose.current = later(() => setOpen(false), 150) }}
        onClick={() => { setCursor(inputRef.current?.selectionStart ?? 0); setOpen(true) }}
        onKeyDown={e => {
          if (!suggestions.length) return
          switch (e.key) {
            case 'ArrowDown':
              e.preventDefault()
              setActive(i => (i + 1) % suggestions.length)
              break
            case 'ArrowUp':
              e.preventDefault()
              setActive(i => (i - 1 + suggestions.length) % suggestions.length)
              break
            case 'Enter':
            case 'Tab':
              e.preventDefault()
              accept(suggestions[safeActive])
              break
            case 'Escape':
              setOpen(false)
              break
          }
        }}
      />
      {suggestions.length > 0 && (
        <ul ref={listRef} className={styles.dropdown} role="listbox"
          data-testid={testId ? `${testId}-suggestions` : undefined}
        >
          {suggestions.map((s, i) => (
            <li
              key={s.replacement}
              className={`${styles.item}${i === safeActive ? ' ' + styles.active : ''}`}
              role="option"
              aria-selected={i === safeActive}
              onMouseDown={e => { e.preventDefault(); accept(s) }}
              onMouseEnter={() => setActive(i)}
            >
              <span className={styles.label}>{s.label}</span>
              {s.detail && <span className={styles.detail}>{s.detail}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export type { ScopeIssue }

export function ScopeConfirmDialog({
  open,
  issues,
  onConfirm,
  onCancel,
}: {
  open: boolean
  issues: ScopeIssue[]
  onConfirm: () => void
  onCancel: () => void
}) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); onCancel() } }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div className={dialogStyles.overlay} onClick={onCancel}>
      <div className={dialogStyles.dialog} role="dialog" aria-modal="true"
        aria-label="Non-existent scope references"
        onClick={e => e.stopPropagation()}
      >
        <h2 className={dialogStyles.title}>Non-existent scope references</h2>
        <div className={dialogStyles.message}>
          The following scopes reference items that don&apos;t exist:
          <ul>
            {issues.map(i => (
              <li key={i.raw}><code>{i.raw}</code> &mdash; {i.message}</li>
            ))}
          </ul>
          Create this token anyway?
        </div>
        <div className={dialogStyles.actions}>
          <button className={dialogStyles.cancel} onClick={onCancel}>Cancel</button>
          <button className={dialogStyles.confirm} onClick={onConfirm}
            data-testid="scope-confirm-create"
          >
            Create anyway
          </button>
        </div>
      </div>
    </div>
  )
}
