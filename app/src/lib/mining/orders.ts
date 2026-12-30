// the player's refinery jobs (« Mes raffinages ») and saved mining setups, kept in this browser. A job starts a
// « Raffinage » countdown in the timers (lib/timers), so its end is announced like any other
import { track } from '../analytics/client'
import { localStore } from '../local-store'
import { timerDef } from '../timers/catalog'
import { startTimer, stopTimer, timers } from '../timers/store'
import type { ShipSetup } from './loadout'

export interface RefineLine {
  // ore slug in mining.json
  ore: string
  // raw SCU sent, and the refined SCU the terminal quoted (null when not given, the site estimates it)
  scu: number
  refined: number | null
}

export interface RefineOrder {
  id: string
  // refinery name as in mining.json
  station: string
  // refining method id (lib/mining/refining.ts)
  method: string
  lines: RefineLine[]
  // aUEC paid, minutes the terminal announced, when it started (ms)
  cost: number
  minutes: number
  at: number
  // collected jobs stay in the history
  collected?: number
  // its countdown in the timers
  timer?: string
}

const n = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(Math.max(v, 0), max) : 0)
const s = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')

function cleanOrders(v: unknown): RefineOrder[] {
  if (!Array.isArray(v)) return []
  return v
    .slice(0, 200)
    .map((x) => {
      const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>
      const lines = Array.isArray(o.lines)
        ? o.lines.slice(0, 12).map((l) => {
            const r = (l && typeof l === 'object' ? l : {}) as Record<string, unknown>
            return { ore: s(r.ore, 60), scu: n(r.scu, 100_000), refined: r.refined == null ? null : n(r.refined, 100_000) }
          })
        : []
      return {
        id: s(o.id, 20),
        station: s(o.station, 80),
        method: s(o.method, 30),
        lines: lines.filter((l) => l.ore && l.scu > 0),
        cost: n(o.cost, 1e10),
        minutes: n(o.minutes, 60 * 24 * 14),
        at: n(o.at, 1e15),
        collected: o.collected == null ? undefined : n(o.collected, 1e15),
        timer: o.timer ? s(o.timer, 40) : undefined,
      }
    })
    .filter((o) => o.id && o.lines.length && o.at > 0)
}

const refineOrders = localStore<RefineOrder[]>('lc-refining', [], cleanOrders)
export const useRefineOrders = refineOrders.use

const uid = () => `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`

export function addRefineOrder(o: Omit<RefineOrder, 'id' | 'timer'>, label: string) {
  const def = timerDef('refinery')
  const timer = def && o.minutes > 0 ? startTimer(def, { s: Math.round(o.minutes * 60), label, at: o.at }) : undefined
  refineOrders.update((all) => [{ ...o, id: uid(), timer }, ...all])
  track('refine_order_added', { method: o.method, station: o.station, ores: o.lines.length, scu: o.lines.reduce((t, l) => t + l.scu, 0) })
}

export function collectOrder(id: string) {
  const o = refineOrders.get().find((x) => x.id === id)
  if (o?.timer) stopTimer(o.timer)
  refineOrders.update((all) => all.map((x) => (x.id === id ? { ...x, collected: Date.now(), timer: undefined } : x)))
}

export function deleteOrder(id: string) {
  const o = refineOrders.get().find((x) => x.id === id)
  if (o?.timer && timers.get().some((t) => t.key === o.timer)) stopTimer(o.timer)
  refineOrders.update((all) => all.filter((x) => x.id !== id))
}

export const orderEnd = (o: RefineOrder) => o.at + o.minutes * 60_000

// ------------------------------------------------------------- setups --

interface SavedSetup {
  id: string
  name: string
  ships: ShipSetup[]
  gadget: string | null
}

function cleanSetups(v: unknown): SavedSetup[] {
  if (!Array.isArray(v)) return []
  return v
    .slice(0, 30)
    .map((x) => {
      const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>
      const ships = Array.isArray(o.ships)
        ? o.ships.slice(0, 6).map((sh) => {
            const r = (sh && typeof sh === 'object' ? sh : {}) as Record<string, unknown>
            const heads = Array.isArray(r.heads)
              ? r.heads.slice(0, 4).map((h) => {
                  const hh = (h && typeof h === 'object' ? h : {}) as Record<string, unknown>
                  return {
                    laser: hh.laser ? s(hh.laser, 60) : null,
                    modules: Array.isArray(hh.modules)
                      ? hh.modules
                          .slice(0, 3)
                          .map((m) => s(m, 60))
                          .filter(Boolean)
                      : [],
                  }
                })
              : []
            return { vehicle: s(r.vehicle, 60), heads }
          })
        : []
      return { id: s(o.id, 20), name: s(o.name, 50), ships: ships.filter((sh) => sh.vehicle), gadget: o.gadget ? s(o.gadget, 60) : null }
    })
    .filter((x) => x.id && x.name && x.ships.length)
}

export const miningSetups = localStore<SavedSetup[]>('lc-mining-setups', [], cleanSetups)

export function saveSetup(setup: Omit<SavedSetup, 'id'> & { id?: string }) {
  const id = setup.id ?? `m${Date.now().toString(36)}`
  miningSetups.update((all) => (all.some((x) => x.id === id) ? all.map((x) => (x.id === id ? { ...setup, id } : x)) : [...all, { ...setup, id }]))
  return id
}
export const deleteSetup = (id: string) => miningSetups.update((all) => all.filter((x) => x.id !== id))
