// the comparator tray, in localStorage so every component and tab shares it
import { useSyncExternalStore } from 'react'
import { localStore } from '../local-store'
import { track } from '../analytics/client'
import { famKey, type CompareLot } from './families'
import type { CompareRef } from './types'

const KEY = 'citadelle.compare.v1'
// more columns than this stop being readable
export const COMPARE_MAX = 6
const valid = (r: unknown): r is CompareRef =>
  Boolean(r && typeof r === 'object' && typeof (r as CompareRef).key === 'string' && typeof (r as CompareRef).family === 'string')

const store = localStore<CompareRef[]>(KEY, [], (v) => (Array.isArray(v) ? v.filter(valid) : []))
const read = store.get
const write = store.set

export const useCompare = store.use

// in the order they were added
export const lotOf = (refs: CompareRef[], fam: string) => refs.filter((r) => famKey(r) === fam)

// a full family drops its oldest item; false when the item was already there
export function addCompare(ref: CompareRef) {
  const refs = read()
  if (refs.some((r) => r.key === ref.key)) return false
  const lot = lotOf(refs, famKey(ref))
  const drop = lot.length >= COMPARE_MAX ? lot[0].key : null
  write([...refs.filter((r) => r.key !== drop), ref])
  track('compare_item_added', { family: ref.familyLabel, item: ref.key, count: lotOf(read(), famKey(ref)).length })
  return true
}

export const removeCompare = (key: string) => write(read().filter((r) => r.key !== key))
// one family (`<kind>-<family>`) or everything
export const clearCompare = (fam?: string) => write(fam ? read().filter((r) => famKey(r) !== fam) : [])

// keys in column order
export const compareHref = (keys: string[]) => `/compare?items=${keys.map(encodeURIComponent).join(',')}`

// what the page on screen is about, set by its compare button or station list; the floating comparator opens on it
interface CompareScope {
  // `<kind>-<family>` of the item shown
  focus?: string
  current?: string
  // for a station, what is sold there
  lots?: CompareLot[]
  place?: string
}

const NO_SCOPE: CompareScope = {}
let scope: CompareScope = NO_SCOPE
const scopeListeners = new Set<() => void>()

export function setCompareScope(next: CompareScope | null) {
  scope = next ?? NO_SCOPE
  scopeListeners.forEach((l) => l())
}

function subscribeScope(l: () => void) {
  scopeListeners.add(l)
  return () => {
    scopeListeners.delete(l)
  }
}

export const useCompareScope = () =>
  useSyncExternalStore(
    subscribeScope,
    () => scope,
    () => NO_SCOPE,
  )
