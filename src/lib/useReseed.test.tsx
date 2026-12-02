import { describe, it, expect } from 'vitest'
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { useReseed } from './useReseed'

const g = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
const settle = () => new Promise((r) => setTimeout(r, 50))

// UploadDialog (its whole form resets on open) and SearchPage (its field follows ?q=) use
// the hook directly; this is the construction PromptDialog's test uses, on the hook alone.
function Field({ open, seed }: { open: boolean; seed: string }) {
  const [v, setV] = useState(seed)
  useReseed(open, seed, setV)
  return <input value={v} onChange={(e) => setV(e.target.value)} />
}

describe('useReseed', () => {
  it('does not replace what was entered before the mount effect ran, and seeds on change and re-open', async () => {
    g.IS_REACT_ACT_ENVIRONMENT = false
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    const type = (text: string) => {
      const el = host.querySelector('input')!
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
    const entered = new Promise<void>((resolve) => {
      new MutationObserver((_, obs) => {
        if (!host.querySelector('input')) return
        obs.disconnect()
        type('typed')
        resolve()
      }).observe(host, { childList: true, subtree: true })
    })
    root.render(<Field open seed="a" />)
    await entered
    await settle()
    expect(host.querySelector('input')!.value).toBe('typed')

    root.render(<Field open seed="b" />)
    await settle()
    expect(host.querySelector('input')!.value).toBe('b')

    type('again')
    root.render(<Field open={false} seed="b" />)
    await settle()
    root.render(<Field open seed="b" />)
    await settle()
    expect(host.querySelector('input')!.value).toBe('b')
    root.unmount()
    host.remove()
    g.IS_REACT_ACT_ENVIRONMENT = true
  })
})
