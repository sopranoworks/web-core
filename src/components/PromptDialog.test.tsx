import { describe, it, expect, vi, afterEach } from 'vitest'
import { createRoot, type Root } from 'react-dom/client'
import { PromptDialog } from './PromptDialog'

// A dialog that a timer opens (Shoka's palette runs a command from setTimeout(fn, 0)) is
// rendered at default priority, so React commits it and runs its passive effects in a LATER
// task. A browser can deliver the user's input (Playwright's fill, a fast typist, a paste)
// between the commit and that task. These tests put the input exactly there - in the
// mutation callback, a microtask after the commit and before any scheduler task - and ask
// whether what was typed survives the effects that then run.

const g = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }

function typeInto(input: HTMLInputElement, text: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  set.call(input, text)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('PromptDialog', () => {
  let root: Root | null = null
  let host: HTMLElement | null = null
  afterEach(() => {
    root?.unmount()
    host?.remove()
    root = null
    host = null
    g.IS_REACT_ACT_ENVIRONMENT = true
  })

  it('keeps what was typed after it mounted and before its effects ran', async () => {
    g.IS_REACT_ACT_ENVIRONMENT = false // the commit must be scheduled, not flushed by act
    host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)

    const typedAtMount = new Promise<void>((resolve) => {
      new MutationObserver((_, obs) => {
        const input = host!.querySelector('input')
        if (!input) return
        obs.disconnect()
        typeInto(input, '_e2e/destination.md')
        resolve()
      }).observe(host!, { childList: true, subtree: true })
    })

    root.render(
      <PromptDialog
        open
        label="Move to path"
        defaultValue="_e2e/source.md"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    )
    await typedAtMount
    // Let every task React scheduled run: the passive effects are among them.
    await new Promise((r) => setTimeout(r, 50))

    expect(host.querySelector('input')!.value).toBe('_e2e/destination.md')
  })

  it('seeds the field again when it is opened again, and when its default changes', async () => {
    g.IS_REACT_ACT_ENVIRONMENT = false
    host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)
    const props = { label: 'Move to path', onConfirm: vi.fn(), onCancel: vi.fn() }
    const settle = () => new Promise((r) => setTimeout(r, 50))
    const value = () => host!.querySelector('input')!.value

    root.render(<PromptDialog {...props} open defaultValue="a.md" />)
    await settle()
    expect(value()).toBe('a.md')

    typeInto(host.querySelector('input')!, 'typed.md')
    await settle()
    expect(value()).toBe('typed.md')

    root.render(<PromptDialog {...props} open defaultValue="b.md" />)
    await settle()
    expect(value()).toBe('b.md') // a new default replaces what was typed

    typeInto(host.querySelector('input')!, 'typed-again.md')
    root.render(<PromptDialog {...props} open={false} defaultValue="b.md" />)
    await settle()
    root.render(<PromptDialog {...props} open defaultValue="b.md" />)
    await settle()
    expect(value()).toBe('b.md') // closed and opened again: seeded again
  })
})
