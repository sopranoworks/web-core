import { useCallback, useEffect, useRef } from 'react'

// A timeout a component starts from an event rather than from an effect: it is cancelled when the
// component is unmounted, and none is started after that. A timer that outlives its component sets
// state nobody shows, and in a test fires after the environment is gone.
export function useTimeouts(): (fn: () => void, ms: number) => () => void {
  const pending = useRef(new Set<ReturnType<typeof setTimeout>>())
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    const timers = pending.current
    return () => {
      mounted.current = false
      timers.forEach((t) => clearTimeout(t))
      timers.clear()
    }
  }, [])

  return useCallback((fn: () => void, ms: number) => {
    if (!mounted.current) return () => {}
    const t = setTimeout(() => {
      pending.current.delete(t)
      fn()
    }, ms)
    pending.current.add(t)
    // Calls it off.
    return () => {
      clearTimeout(t)
      pending.current.delete(t)
    }
  }, [])
}
