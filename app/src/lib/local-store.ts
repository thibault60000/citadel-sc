// a localStorage value shared by every component and tab, read with useSyncExternalStore. `clean` validates what
// was read (older version, hand edit); `migrate` fills the store from an older key the first time
import { useSyncExternalStore } from 'react'

interface LocalStore<T> {
  use: () => T
  get: () => T
  set: (next: T) => void
  update: (fn: (v: T) => T) => void
  key: string
}

export function localStore<T>(key: string, empty: T, clean: (v: unknown) => T, migrate?: () => T | null): LocalStore<T> {
  const listeners = new Set<() => void>()
  let cache: T | null = null

  const get = (): T => {
    if (cache) return cache
    try {
      const raw = localStorage.getItem(key)
      cache = raw === null ? (migrate?.() ?? empty) : clean(JSON.parse(raw))
    } catch {
      cache = empty
    }
    return cache
  }
  const set = (next: T) => {
    cache = next
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      // private mode or full storage, kept for the page's life
    }
    listeners.forEach((l) => l())
    // the account's sync (src/lib/account/sync.ts) saves a few seconds after a change
    window.dispatchEvent(new Event('citadelle:write'))
  }
  const subscribe = (l: () => void) => {
    listeners.add(l)
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key && e.key !== null) return
      cache = null
      l()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(l)
      window.removeEventListener('storage', onStorage)
    }
  }
  return {
    key,
    get,
    set,
    update: (fn) => set(fn(get())),
    use: () => useSyncExternalStore(subscribe, get, () => empty),
  }
}

// false during the server render and the first paint
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
}
