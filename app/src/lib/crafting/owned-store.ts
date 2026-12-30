// kept in this browser, and in the account once signed in. A blueprint is owned for good in the game, so merging two
// devices adds their lists up
import { localStore } from '../local-store'

interface OwnedState {
  v: 1
  owned: string[]
  // last import from the game's files
  imported: string | null
}

const EMPTY: OwnedState = { v: 1, owned: [], imported: null }

export const cleanOwned = (v: unknown): OwnedState => {
  if (!v || typeof v !== 'object') return EMPTY
  const x = v as Partial<OwnedState>
  const owned = Array.isArray(x.owned) ? [...new Set(x.owned.filter((s): s is string => typeof s === 'string' && s.length > 0 && s.length < 120))] : []
  return { v: 1, owned, imported: typeof x.imported === 'string' ? x.imported : null }
}

const ownedStore = localStore<OwnedState>('citadelle.blueprints.v1', EMPTY, cleanOwned)
export const useOwned = ownedStore.use

export const setOwned = (slug: string, on: boolean) =>
  ownedStore.update((s) => {
    const has = s.owned.includes(slug)
    if (on === has) return s
    return { ...s, owned: on ? [...s.owned, slug] : s.owned.filter((x) => x !== slug) }
  })

// an import only ever adds
export const addOwned = (slugs: string[], fromGame = true) =>
  ownedStore.update((s) => ({
    ...s,
    owned: [...new Set([...s.owned, ...slugs])],
    imported: fromGame ? new Date().toISOString() : s.imported,
  }))

export const clearOwned = () => ownedStore.set(EMPTY)
