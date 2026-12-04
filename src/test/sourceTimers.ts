// A timer a source file started and nobody cancelled outlives its component. It then fires after
// the test file's environment is gone ("ReferenceError: window is not defined"), or the worker
// ends first, by how long the tests after it take. So it is judged where time does not decide it:
// whatever a source file has left pending once the trees are unmounted.

type Handle = ReturnType<typeof setTimeout>

const pending = new Map<Handle, string>()

// startedBy answers the source line that called the timer function, or null when the caller is a
// library or a test.
function startedBy(): string | null {
  // 0 "Error", 1 this function, 2 the wrapper, 3 whoever called setTimeout.
  const frame = new Error().stack?.split('\n')[3] ?? ''
  if (/node_modules|\/src\/test\/|\.(test|spec)\.tsx?/.test(frame)) return null
  return /\/src\/(?!.*\/src\/)[^:]+\.tsx?:\d+/.exec(frame)?.[0] ?? null
}

export function watchSourceTimers(): void {
  const g = globalThis as any
  const { setTimeout: set, setInterval: every, clearTimeout: clear, clearInterval: stop } = g
  g.setTimeout = function (fn: (...a: unknown[]) => void, ms?: number, ...args: unknown[]) {
    const from = startedBy()
    if (from === null) return set(fn, ms, ...args)
    const handle: Handle = set(
      (...a: unknown[]) => {
        pending.delete(handle)
        fn(...a)
      },
      ms,
      ...args,
    )
    pending.set(handle, `setTimeout from ${from}`)
    return handle
  }
  g.setInterval = function (fn: (...a: unknown[]) => void, ms?: number, ...args: unknown[]) {
    const from = startedBy()
    const handle: Handle = every(fn, ms, ...args)
    if (from !== null) pending.set(handle, `setInterval from ${from}`)
    return handle
  }
  g.clearTimeout = (handle: Handle) => {
    pending.delete(handle)
    clear(handle)
  }
  g.clearInterval = (handle: Handle) => {
    pending.delete(handle)
    stop(handle)
  }
}

export function sourceTimersPending(): string[] {
  return [...pending.values()]
}

// takeSourceTimers answers what is pending and cancels it, so that one leak is reported where it
// happened and fires nowhere else.
export function takeSourceTimers(): string[] {
  const left = sourceTimersPending()
  for (const handle of pending.keys()) globalThis.clearTimeout(handle)
  return left
}
