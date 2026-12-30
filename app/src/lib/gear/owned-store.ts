// kept in this browser, and in the account once signed in. Merging two devices unions the collected armor slugs
import { localStore } from '../local-store'

interface OwnedArmorState {
  v: 1
  owned: string[]
}

const EMPTY: OwnedArmorState = { v: 1, owned: [] }

const cleanOwnedArmors = (v: unknown): OwnedArmorState => {
  if (!v || typeof v !== 'object') return EMPTY
  const x = v as Partial<OwnedArmorState>
  const owned = Array.isArray(x.owned) ? [...new Set(x.owned.filter((s): s is string => typeof s === 'string' && s.length > 0 && s.length < 160))] : []
  return { v: 1, owned }
}

const armorStore = localStore<OwnedArmorState>('citadelle.armors.v1', EMPTY, cleanOwnedArmors)
export const useOwnedArmors = armorStore.use

export const setArmorOwned = (slug: string, on: boolean) =>
  armorStore.update((s) => {
    const has = s.owned.includes(slug)
    if (on === has) return s
    return { ...s, owned: on ? [...s.owned, slug] : s.owned.filter((x) => x !== slug) }
  })

export const setArmorsOwned = (slugs: string[], on: boolean) =>
  armorStore.update((s) => {
    if (!slugs.length) return s
    if (on) {
      const next = [...new Set([...s.owned, ...slugs])]
      return next.length === s.owned.length ? s : { ...s, owned: next }
    }
    const drop = new Set(slugs)
    const next = s.owned.filter((x) => !drop.has(x))
    return next.length === s.owned.length ? s : { ...s, owned: next }
  })

export const clearOwnedArmors = () => armorStore.set(EMPTY)
