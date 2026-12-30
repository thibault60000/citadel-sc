// the player's cargo plan, kept in this browser only
import { localStore } from '../local-store'
import { newId } from '../fleet/model'
import { CRATE_SIZES } from '../ships/cargo'
import type { Crates } from './place'

export type Status = 'todo' | 'loaded' | 'done'

export interface Delivery {
  id: string
  name: string
  from: string
  to: string
  crates: Crates
  // aUEC
  reward: number | null
  status: Status
  // index of the hold's grids (one per physical grid); null lets the plan pick
  bay: number | null
  done?: string
}

interface CargoState {
  v: 1
  ship: string | null
  deliveries: Delivery[]
}

export const MAX_DELIVERIES = 60
const EMPTY: CargoState = { v: 1, ship: null, deliveries: [] }

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')
const whole = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.round(v))) : 0)

export function cleanCargo(raw: unknown): CargoState {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const list = Array.isArray(o.deliveries) ? o.deliveries : []
  const deliveries: Delivery[] = []
  for (const x of list.slice(0, MAX_DELIVERIES)) {
    if (!x || typeof x !== 'object') continue
    const d = x as Record<string, unknown>
    const crates: Crates = {}
    const src = (d.crates && typeof d.crates === 'object' ? d.crates : {}) as Record<string, unknown>
    for (const s of CRATE_SIZES) {
      const n = whole(src[s], 999)
      if (n) crates[s] = n
    }
    deliveries.push({
      id: text(d.id, 40) || newId(),
      name: text(d.name, 60),
      from: text(d.from, 60),
      to: text(d.to, 60),
      crates,
      reward: typeof d.reward === 'number' && d.reward > 0 ? whole(d.reward, 99_999_999) : null,
      status: d.status === 'loaded' || d.status === 'done' ? d.status : 'todo',
      bay: typeof d.bay === 'number' && d.bay >= 0 && d.bay < 64 ? Math.floor(d.bay) : null,
      ...(typeof d.done === 'string' && !Number.isNaN(Date.parse(d.done)) ? { done: d.done } : {}),
    })
  }
  return { v: 1, ship: typeof o.ship === 'string' ? text(o.ship, 80) || null : null, deliveries }
}

const cargoStore = localStore<CargoState>('citadelle.cargo.v1', EMPTY, cleanCargo)
export const useCargo = cargoStore.use

export const setShip = (ship: string) => cargoStore.update((s) => ({ ...s, ship, deliveries: s.deliveries.map((d) => ({ ...d, bay: null })) }))
export const addDelivery = (d: Omit<Delivery, 'id' | 'status' | 'bay'>) =>
  cargoStore.update((s) =>
    s.deliveries.length >= MAX_DELIVERIES ? s : { ...s, deliveries: [...s.deliveries, { ...d, id: newId(), status: 'todo', bay: null }] },
  )
export const patchDelivery = (id: string, patch: Partial<Omit<Delivery, 'id'>>) =>
  cargoStore.update((s) => ({ ...s, deliveries: s.deliveries.map((d) => (d.id === id ? { ...d, ...patch } : d)) }))
export const removeDelivery = (id: string) => cargoStore.update((s) => ({ ...s, deliveries: s.deliveries.filter((d) => d.id !== id) }))
export const markDelivered = (id: string) => patchDelivery(id, { status: 'done', bay: null, done: new Date().toISOString() })
export const moveDelivery = (id: string, by: number) =>
  cargoStore.update((s) => {
    const i = s.deliveries.findIndex((d) => d.id === id)
    const j = i + by
    if (i < 0 || j < 0 || j >= s.deliveries.length) return s
    const next = [...s.deliveries]
    ;[next[i], next[j]] = [next[j], next[i]]
    return { ...s, deliveries: next }
  })
export const clearDeliveries = (done: boolean) => cargoStore.update((s) => ({ ...s, deliveries: s.deliveries.filter((d) => (d.status === 'done') !== done) }))
