import { useEffect, useRef } from 'react'

// Seed a controlled field when a dialog is OPENED AGAIN or its seed CHANGES - not for the
// seed the field's own useState already took at mount.
//
// `useEffect(() => { if (open) setValue(seed) }, [open, seed])` also runs on mount. It runs
// after the commit, and when the component was rendered from a timer or a promise that is a
// later task, so anything the user typed (or a test filled) in the gap is replaced by the
// seed. `seeded` holds what the field was seeded with: the initial state's seed until the
// dialog closes or the seed changes. `apply` is called with the new seed; it is not a
// dependency (it is a bundle of state setters).
export function useReseed<T>(open: boolean, seed: T, apply: (seed: T) => void): void {
  const seeded = useRef<{ value: T } | null>(open ? { value: seed } : null)
  useEffect(() => {
    if (!open) {
      seeded.current = null
      return
    }
    if (seeded.current !== null && Object.is(seeded.current.value, seed)) return
    seeded.current = { value: seed }
    apply(seed)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, seed])
}
