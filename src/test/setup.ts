import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach, expect } from 'vitest'
import { cleanup } from '@testing-library/react'
import { takeSourceTimers, watchSourceTimers } from './sourceTimers'

watchSourceTimers()

// Unmount React trees between tests so component state never leaks across cases; what a source
// file leaves pending after that fails the test that left it.
afterEach(() => {
  cleanup()
  expect(takeSourceTimers(), 'timers left pending after unmount').toEqual([])
})

// And what was started after the last unmount, by something that was still on its way.
afterAll(() => {
  expect(takeSourceTimers(), 'timers started after the last unmount').toEqual([])
})

// jsdom does not implement matchMedia; the responsive shell reads it. Provide a
// minimal, non-matching stub so components that call matchMedia render the wide
// layout in unit tests. E2E (Playwright) exercises the real responsive behaviour.
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList
}
