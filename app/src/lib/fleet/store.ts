// the fleet lives in this browser only
import { track } from '../analytics/client'
import { localStore } from '../local-store'
import { cleanFleet, newId, type Fleet, type FleetBuild, type FleetShip, type ShipOrigin } from './model'

export { cleanFleet } from './model'
export type { FleetShip, ShipOrigin } from './model'

const EMPTY: Fleet = { v: 1, ships: [] }

// the old « Ma session » hangar (owned ship slugs) seeds the first fleet
const HANGAR_V1 = 'citadelle.hangar.v1'
function fromHangar(): Fleet | null {
  const old = JSON.parse(localStorage.getItem(HANGAR_V1) ?? 'null')
  if (!Array.isArray(old) || !old.length) return null
  return cleanFleet({ ships: old.filter((s) => typeof s === 'string').map((slug: string) => ({ slug })) })
}

export const fleetStore = localStore<Fleet>('citadelle.fleet.v1', EMPTY, cleanFleet, fromHangar)
export const useFleet = fleetStore.use

export function addShip(slug: string, build: FleetBuild | null = null, origin: ShipOrigin | null = null): string {
  const id = newId()
  const before = fleetStore.get().ships.length
  fleetStore.update((f) => ({ ...f, ships: [...f.ships, { id, slug, nickname: '', origin, build, added: new Date().toISOString() }] }))
  if (!before) track('fleet_created', { ship: slug })
  track('fleet_ship_added', { ship: slug, fleet_size: before + 1, origin, with_build: Boolean(build) })
  return id
}
// a fleet shared by link, appended to this one
export function addShips(list: Omit<FleetShip, 'id' | 'added'>[]) {
  const at = new Date().toISOString()
  const before = fleetStore.get().ships.length
  fleetStore.update((f) => ({ ...f, ships: [...f.ships, ...list.map((s) => ({ ...s, id: newId(), added: at }))] }))
  if (!before && list.length) track('fleet_created', { ship: list[0].slug, imported: true })
  track('fleet_imported', { count: list.length, fleet_size: before + list.length })
}
export const updateShip = (id: string, patch: Partial<Omit<FleetShip, 'id'>>) =>
  fleetStore.update((f) => ({ ...f, ships: f.ships.map((s) => (s.id === id ? { ...s, ...patch } : s)) }))
function removeWhere(gone: (s: FleetShip) => boolean) {
  const out = fleetStore.get().ships.filter(gone)
  if (!out.length) return
  fleetStore.update((f) => ({ ...f, ships: f.ships.filter((s) => !gone(s)) }))
  const left = fleetStore.get().ships.length
  for (const s of out) track('fleet_ship_removed', { ship: s.slug, fleet_size: left })
}
export const removeShip = (id: string) => removeWhere((s) => s.id === id)
export const removeSlug = (slug: string) => removeWhere((s) => s.slug === slug)

// each slug once, for « Ma session »
export const ownedSlugs = (f: Fleet) => [...new Set(f.ships.map((s) => s.slug))]
