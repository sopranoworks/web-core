import { describe, it, expect, vi, afterEach } from 'vitest'
import { createRoot, type Root } from 'react-dom/client'
import type { ReactElement } from 'react'
import { TypeToConfirmDialog } from './TypeToConfirmDialog'
import { RenameDialog } from './RenameDialog'
import { MoveProjectDialog } from './MoveProjectDialog'

// The same defect PromptDialog had (PromptDialog.test.tsx): a seeding effect that also ran
// on mount replaced what was typed between the commit and the effect. Input is delivered
// from the mutation callback - a microtask after the commit, before any scheduler task.

const g = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
const settle = () => new Promise((r) => setTimeout(r, 50))

function set(el: HTMLInputElement | HTMLSelectElement, value: string) {
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement
  Object.getOwnPropertyDescriptor(proto.prototype, 'value')!.set!.call(el, value)
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }))
}

interface Case {
  name: string
  selector: string
  typed: string
  render: (open: boolean) => ReactElement
}

const noop = vi.fn()
const cases: Case[] = [
  {
    name: 'TypeToConfirmDialog',
    selector: 'input',
    typed: 'proj',
    render: (open) => (
      <TypeToConfirmDialog open={open} title="Delete" message="m" expected="proj" onConfirm={noop} onCancel={noop} />
    ),
  },
  {
    name: 'RenameDialog',
    selector: 'input',
    typed: 'newname',
    render: (open) => (
      <RenameDialog open={open} kind="project" currentName="old" onConfirm={noop} onCancel={noop} />
    ),
  },
  {
    name: 'MoveProjectDialog',
    selector: 'select',
    typed: 'nsB',
    render: (open) => (
      <MoveProjectDialog
        open={open}
        sourceNamespace="nsA"
        project="p"
        targets={['nsB', 'nsC']}
        onConfirm={noop}
        onCancel={noop}
      />
    ),
  },
]

describe.each(cases)('$name', (c) => {
  let root: Root | null = null
  let host: HTMLElement | null = null
  afterEach(() => {
    root?.unmount()
    host?.remove()
    root = host = null
    g.IS_REACT_ACT_ENVIRONMENT = true
  })
  const mount = () => {
    g.IS_REACT_ACT_ENVIRONMENT = false
    host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)
  }
  const field = () => host!.querySelector<HTMLInputElement | HTMLSelectElement>(c.selector)!

  it('keeps what was entered after it mounted and before its effects ran', async () => {
    mount()
    const entered = new Promise<void>((resolve) => {
      new MutationObserver((_, obs) => {
        const el = host!.querySelector<HTMLInputElement | HTMLSelectElement>(c.selector)
        if (!el) return
        obs.disconnect()
        set(el, c.typed)
        resolve()
      }).observe(host!, { childList: true, subtree: true })
    })
    root!.render(c.render(true))
    await entered
    await settle()
    expect(field().value).toBe(c.typed)
  })

  it('is empty/seeded again when opened again', async () => {
    mount()
    root!.render(c.render(true))
    await settle()
    const seed = field().value
    set(field(), c.typed)
    await settle()
    expect(field().value).toBe(c.typed)
    root!.render(c.render(false))
    await settle()
    root!.render(c.render(true))
    await settle()
    expect(field().value).toBe(seed)
  })
})
