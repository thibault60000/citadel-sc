// the wikelo tracker, kept in this browser only
import { track as sendEvent } from '../analytics/client'
import { localStore } from '../local-store'
import { consume, type Inventory, type Order } from './progress'

export interface WikeloState {
  v: 1
  inv: Inventory
  tracked: string[]
  // contract id -> when it was handed in
  done: Record<string, string>
}

const EMPTY: WikeloState = { v: 1, inv: {}, tracked: [], done: {} }
const MAX = 99_999

const qty = (n: unknown) => Math.max(0, Math.min(MAX, Math.round(Number(n)) || 0))

export const cleanWikelo = (v: unknown): WikeloState => {
  if (!v || typeof v !== 'object') return EMPTY
  const x = v as Partial<WikeloState>
  const inv: Inventory = {}
  for (const [k, n] of Object.entries(x.inv && typeof x.inv === 'object' ? x.inv : {})) if (qty(n)) inv[k] = qty(n)
  const tracked = Array.isArray(x.tracked) ? [...new Set(x.tracked.filter((t): t is string => typeof t === 'string'))] : []
  const done: Record<string, string> = {}
  for (const [k, d] of Object.entries(x.done && typeof x.done === 'object' ? x.done : {})) if (typeof d === 'string') done[k] = d
  return { v: 1, inv, tracked, done }
}

// a follow-up starts when nothing is followed and the inventory is empty
const firstUse = () => {
  const s = wikeloStore.get()
  if (!s.tracked.length && !Object.keys(s.inv).length) sendEvent('wikelo_started')
}

export const wikeloStore = localStore<WikeloState>('citadelle.wikelo.v1', EMPTY, cleanWikelo)
export const useWikelo = wikeloStore.use

export function setCount(id: string, n: number) {
  if (qty(n)) firstUse()
  wikeloStore.update((s) => {
    const inv = { ...s.inv }
    if (qty(n)) inv[id] = qty(n)
    else delete inv[id]
    return { ...s, inv }
  })
}

export const track = (id: string) => {
  firstUse()
  if (!wikeloStore.get().tracked.includes(id)) sendEvent('wikelo_tracked', { contract: id })
  wikeloStore.update((s) => (s.tracked.includes(id) ? s : { ...s, tracked: [...s.tracked, id] }))
}
export const untrack = (id: string) => wikeloStore.update((s) => ({ ...s, tracked: s.tracked.filter((t) => t !== id) }))

// up (-1) or down (+1) in the priority order
export function moveTracked(id: string, by: -1 | 1) {
  wikeloStore.update((s) => {
    const i = s.tracked.indexOf(id)
    const j = i + by
    if (i < 0 || j < 0 || j >= s.tracked.length) return s
    const tracked = [...s.tracked]
    ;[tracked[i], tracked[j]] = [tracked[j], tracked[i]]
    return { ...s, tracked }
  })
}

// leaves the followed list; with `spend` its items leave the inventory too
export function handIn(id: string, orders: Order[], spend: boolean) {
  wikeloStore.update((s) => ({
    ...s,
    inv: spend ? consume(s.inv, orders) : s.inv,
    tracked: s.tracked.filter((t) => t !== id),
    done: { ...s.done, [id]: new Date().toISOString() },
  }))
}
export const undoHandIn = (id: string) =>
  wikeloStore.update((s) => {
    const done = { ...s.done }
    delete done[id]
    return { ...s, done }
  })
