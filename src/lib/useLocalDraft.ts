import { useCallback, useEffect, useRef, useState } from 'react'

// useLocalDraft persists an unsent text draft to localStorage under
// `wc-draft:${key}`, so a typed-but-not-yet-submitted value survives a page
// reload or a navigation away and back (the design overview's save-and-pause for
// the message/response tile inputs). It behaves like a drop-in
// `useState<string>('')`, plus a `clear()` to drop the persisted draft (call it on
// a successful submit). Pass `key = null` to opt out of persistence entirely
// (pure in-memory state) — e.g. a historical/read-only tile.
//
// It is SSR/lockdown-safe: any localStorage access is guarded, so a missing or
// throwing storage (private mode, disabled) degrades to plain in-memory state.
export function useLocalDraft(key: string | null): [string, (v: string) => void, () => void] {
  const storageKey = key == null ? null : `wc-draft:${key}`

  const read = (k: string | null): string => {
    if (k == null || typeof localStorage === 'undefined') return ''
    try {
      return localStorage.getItem(k) ?? ''
    } catch {
      return ''
    }
  }

  const [value, setValue] = useState<string>(() => read(storageKey))

  // Re-hydrate when the key changes (navigating to a different order/tile) so each
  // input reflects its own persisted draft. A ref tracks the last-hydrated key to
  // avoid clobbering an in-progress edit on unrelated re-renders.
  const lastKey = useRef<string | null>(storageKey)
  useEffect(() => {
    if (lastKey.current !== storageKey) {
      lastKey.current = storageKey
      setValue(read(storageKey))
    }
  }, [storageKey])

  const set = useCallback(
    (v: string) => {
      setValue(v)
      if (storageKey == null || typeof localStorage === 'undefined') return
      try {
        if (v === '') localStorage.removeItem(storageKey)
        else localStorage.setItem(storageKey, v)
      } catch {
        /* storage unavailable — keep in-memory value */
      }
    },
    [storageKey],
  )

  const clear = useCallback(() => {
    setValue('')
    if (storageKey == null || typeof localStorage === 'undefined') return
    try {
      localStorage.removeItem(storageKey)
    } catch {
      /* ignore */
    }
  }, [storageKey])

  return [value, set, clear]
}
