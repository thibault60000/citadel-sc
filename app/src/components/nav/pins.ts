import { useSyncExternalStore } from 'react'
import { track } from '@/lib/analytics/client'
import { APPS, DEFAULT_PINS } from '@/lib/apps'

export type { PlacedApp } from '@/lib/apps'

// pins and recent pages, kept in this browser

const MAX_PINS = 16
const PINS = 'lc-pins'
export const RECENT = 'lc-recent'
const CHANGE = 'lc-apps-change'

export function readList(key: string, fallback: string[]): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null')
    // weapons moved from /gear?kind=weapon to /weapons; pins and recent pages follow
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').map((x) => (x === '/gear?kind=weapon' ? '/weapons' : x)) : fallback
  } catch {
    return fallback
  }
}
export function writeList(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list))
  } catch {
    // private mode: the list lasts for the visit
  }
  cache.delete(key)
  window.dispatchEvent(new Event(CHANGE))
}
// same array between reads, as useSyncExternalStore wants
const cache = new Map<string, string[]>()
const listStore = (key: string, fallback: string[]) => ({
  subscribe: (cb: () => void) => {
    window.addEventListener(CHANGE, cb)
    window.addEventListener('storage', cb)
    return () => {
      window.removeEventListener(CHANGE, cb)
      window.removeEventListener('storage', cb)
    }
  },
  get: () => {
    if (!cache.has(key)) cache.set(key, readList(key, fallback))
    return cache.get(key)!
  },
  server: () => fallback,
})
const pinStore = listStore(PINS, DEFAULT_PINS)
const recentStore = listStore(RECENT, [])
export const usePins = () => useSyncExternalStore(pinStore.subscribe, pinStore.get, pinStore.server)
export const useRecent = () => useSyncExternalStore(recentStore.subscribe, recentStore.get, recentStore.server)

export const togglePin = (href: string) => {
  const pins = pinStore.get()
  const next = pins.includes(href) ? pins.filter((p) => p !== href) : [...pins, href].slice(-MAX_PINS)
  writeList(PINS, next)
  track('favorite_toggled', { app: byHref(href)?.label ?? href, pinned: next.includes(href), count: next.length })
}

export const movePin = (fromHref: string, toHref: string) => {
  if (fromHref === toHref) return
  const pins = pinStore.get()
  const from = pins.indexOf(fromHref)
  const to = pins.indexOf(toHref)
  if (from < 0 || to < 0) return
  const next = [...pins]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  writeList(PINS, next)
}

export const shiftPin = (href: string, delta: -1 | 1) => {
  const pins = pinStore.get()
  const idx = pins.indexOf(href)
  const target = idx + delta
  if (idx < 0 || target < 0 || target >= pins.length) return
  const next = [...pins]
  ;[next[idx], next[target]] = [next[target], next[idx]]
  writeList(PINS, next)
}

export const resetPins = () => {
  writeList(PINS, [...DEFAULT_PINS])
}

export const byHref = (href: string) => APPS.find((a) => a.href === href)
