import { t } from '@/i18n/runtime'
import type { SpotKind, TradeCommodity, TradeSpot } from './types'

// route planner for quick hauls; travel time is a rough guess from the place hierarchy (the trade data
// has no coordinates)

// a coarse position: a planet (with its moons and lagrange stations) or a lone place (gateway, Nyx stations)
interface Zone {
  key: string
  system: string
  planet: string | null
  place: string | null
  label: string
  hint: string | null
}

export interface PlannedRoute {
  commodity: string
  slug: string
  illegal: boolean
  from: TradeSpot
  to: TradeSpot
  load: number
  profit: number
  cost: number
  marginPct: number
  // minutes: reach the pickup, load, fly, unload
  reach: number
  minutes: number
  perMinute: number
  // both terminals load and unload the hold themselves
  auto: boolean
  // demand at the drop is a guess (nobody reported it), so the load stays cautious
  guess: boolean
  // minutes of one more run from the drop: fly back, load, fly, unload
  again: number
  // full runs before the pickup stock or the drop demand runs dry
  trips: number
}

interface PlanOptions {
  hold: number
  // aUEC the player can spend on the cargo, caps the load
  budget?: number
  system?: string
  zone?: Zone | null
  // only terminals that load the hold for you
  autoOnly?: boolean
  legalOnly?: boolean
  query?: string
}

// rough minutes, tuned for a medium hauler and quantum travel inside a system
const HOP = { sameSpot: 0, sameBody: 4, samePlanet: 7, otherPlanet: 12, otherSystem: 30 }
const STOP = { station: 4, gateway: 4, city: 7, outpost: 8 }
const NO_ELEVATOR = 4
// loading by hand with the tractor beam: a couple of minutes, plus about half a minute per 32 SCU crate
const handling = (load: number) => 2 + Math.ceil(load / 64)
// the terminal fills the hold by itself, a minute plus about one per 250 SCU
const autoHandling = (load: number) => 1 + Math.ceil(load / 250)

// a cautious guess from the terminal's size when nobody reported the quantity. An outpost never takes a capital hold,
// and the fuller its inventory, the less it still buys
const UNKNOWN_SCU: Record<SpotKind, number> = { outpost: 100, city: 500, station: 500, gateway: 1000 }
const FILL = [1, 1, 1, 0.6, 0.6, 0.3, 0.3, 0]

/** @public used by the data repo (la-citadelle-donnees) */
export function capacity(s: TradeSpot, side: 'buy' | 'sell'): { scu: number; guess: boolean } {
  if (s.scu) return { scu: s.scu, guess: false }
  const base = UNKNOWN_SCU[s.kind ?? 'outpost']
  return { scu: side === 'sell' && s.status ? Math.round(base * FILL[s.status]) : base, guess: true }
}

// a price nobody confirmed for a while: still listed, flagged as to be checked
const STALE_DAYS = 10
export const stale = (s: TradeSpot, fetched: number | undefined) => Boolean(s.seen && fetched && fetched - s.seen > STALE_DAYS * 86400)

// gap between the current price and its recent average (price_*_avg) beyond which the price gets a warning
const AVG_NOTABLE_PCT = 0.15
const AVG_SUSPECT_PCT = 0.35

type PriceLevel = 'ok' | 'notable' | 'suspect'

// the second reading on this price
//  - 'agree': it read the same price (within 10 %) lately, so the price holds even when old
//  - 'moved': it read another price more recently than the main source, so the shown one may be outdated
//  - null: no reading, an old one, or an absurd one (a digit too many, 47 400 for 7 400)
const CROSS_AGREE_PCT = 0.1
const CROSS_MOVED_PCT = 0.15
type CrossReading = 'agree' | 'moved' | null
export function crossReading(s: TradeSpot, fetched: number | undefined): CrossReading {
  const c = s.check
  if (!c || !(c.price > 0) || (fetched && fetched - c.at > STALE_DAYS * 86400)) return null
  const ratio = c.price / s.price
  if (ratio > 2 || ratio < 0.5) return null
  const gap = Math.abs(c.price - s.price) / s.price
  if (gap <= CROSS_AGREE_PCT) return 'agree'
  return gap > CROSS_MOVED_PCT && c.at > (s.seen ?? 0) ? 'moved' : null
}

export function priceLevel(s: TradeSpot, fetched: number | undefined): PriceLevel {
  const cross = crossReading(s, fetched)
  // once the second source confirms it, neither age nor a gap to the average makes it doubtful
  if (cross === 'agree') return 'ok'
  if (cross === 'moved') return Math.abs(s.check!.price - s.price) / s.price > AVG_SUSPECT_PCT ? 'suspect' : 'notable'
  if (stale(s, fetched)) return 'suspect'
  if (!s.avg) return 'ok'
  const gap = Math.abs(s.price - s.avg) / s.avg
  if (gap > AVG_SUSPECT_PCT) return 'suspect'
  if (gap > AVG_NOTABLE_PCT) return 'notable'
  return 'ok'
}

const PRICE_LEVEL_RANK: Record<PriceLevel, number> = { ok: 0, notable: 1, suspect: 2 }
export const worstPriceLevel = (a: PriceLevel, b: PriceLevel): PriceLevel => (PRICE_LEVEL_RANK[a] >= PRICE_LEVEL_RANK[b] ? a : b)

export function priceLevelLabel(level: PriceLevel): string | null {
  if (level === 'notable') return t('Écart notable')
  if (level === 'suspect') return t('Prix à vérifier en jeu')
  return null
}

interface Pos {
  system: string
  planet?: string | null
  moon?: string | null
  place?: string | null
}

export function hop(a: Pos, b: Pos): number {
  if (a.system !== b.system) return HOP.otherSystem
  if (a.place && a.place === b.place) return HOP.sameSpot
  // places with no planet (gateways, Nyx) are their own neighbourhood
  if (!a.planet || !b.planet || a.planet !== b.planet) return HOP.otherPlanet
  return (a.moon ?? null) === (b.moon ?? null) ? HOP.sameBody : HOP.samePlanet
}

// the terminal fills (or empties) the hold by itself, or the crates go through the freight elevator by hand
function stop(s: TradeSpot, load: number): number {
  if (s.autoLoad) return STOP[s.kind ?? 'outpost'] + autoHandling(load)
  return STOP[s.kind ?? 'outpost'] + handling(load) + (s.elevator === false ? NO_ELEVATOR : 0)
}

export function reachLabel(minutes: number): string {
  if (minutes <= HOP.sameSpot) return t('sur place')
  if (minutes <= HOP.sameBody) return t('juste à côté')
  if (minutes <= HOP.samePlanet) return t('même planète')
  if (minutes <= HOP.otherPlanet) return t('autre planète')
  return t('autre système')
}

// starting points the player can pick, one per planet plus the places floating alone
export function zones(commodities: TradeCommodity[]): Zone[] {
  const spots = new Map<string, TradeSpot>()
  for (const c of commodities) for (const s of [...c.buy, ...c.sell]) spots.set(s.terminal, s)
  const out = new Map<string, Zone & { hubs: Map<string, number> }>()
  for (const s of spots.values()) {
    if (!s.system) continue
    const key = s.planet ? `${s.system}/${s.planet}` : `${s.system}/@${s.place}`
    const z = out.get(key) ?? {
      key,
      system: s.system,
      planet: s.planet ?? null,
      place: s.planet ? null : s.place,
      label: s.planet ?? s.place,
      hint: null,
      hubs: new Map(),
    }
    // a city names the planet best (Lorville, Area 18...), otherwise a station in orbit
    if (s.planet && !s.moon && s.kind !== 'outpost') z.hubs.set(s.place, (s.kind === 'city' ? 100 : 0) + (z.hubs.get(s.place) ?? 0) + 1)
    out.set(key, z)
  }
  return [...out.values()]
    .map(({ hubs, ...z }) => ({ ...z, hint: [...hubs].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null }))
    .sort((a, b) => a.system.localeCompare(b.system) || Number(!a.planet) - Number(!b.planet) || a.label.localeCompare(b.label))
}

// every profitable pair inside a system, scored by aUEC per minute from where the player stands
export function planRoutes(commodities: TradeCommodity[], o: PlanOptions): PlannedRoute[] {
  const q = (o.query ?? '').trim().toLowerCase()
  const here: Pos | null = o.zone ? { system: o.zone.system, planet: o.zone.planet, place: o.zone.place } : null
  const out: PlannedRoute[] = []
  for (const c of commodities) {
    if (o.legalOnly && c.illegal) continue
    const named = !q || c.name.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q)
    for (const from of c.buy) {
      if (o.system && from.system !== o.system) continue
      for (const to of c.sell) {
        if (from.system !== to.system || from.place === to.place || to.price <= from.price) continue
        if (!named && !from.place.toLowerCase().includes(q) && !to.place.toLowerCase().includes(q)) continue
        const auto = Boolean(from.autoLoad && to.autoLoad)
        if (o.autoOnly && !auto) continue
        // stock at the pickup, demand at the drop and the wallet cap the load
        const stock = capacity(from, 'buy')
        const demand = capacity(to, 'sell')
        const load = Math.min(o.hold, stock.scu, demand.scu, o.budget ? Math.floor(o.budget / from.price) : o.hold)
        if (load <= 0) continue
        const reach = here ? hop(here, from) : 0
        const leg = stop(from, load) + hop(from, to) + stop(to, load)
        const minutes = reach + leg
        const profit = (to.price - from.price) * load
        out.push({
          commodity: c.name,
          slug: c.slug,
          illegal: c.illegal,
          from,
          to,
          load,
          profit,
          cost: from.price * load,
          marginPct: (to.price - from.price) / from.price,
          reach,
          minutes,
          perMinute: profit / minutes,
          auto,
          guess: demand.guess && demand.scu < o.hold,
          again: hop(to, from) + leg,
          trips: Math.max(1, Math.floor(Math.min(stock.scu, demand.scu) / load)),
        })
      }
    }
  }
  return out
}

// one route per commodity and pickup, so the list is not the same cargo ten times
export const routeKey = (r: PlannedRoute) => `${r.slug}|${r.from.place}`
export function distinct(routes: PlannedRoute[]): PlannedRoute[] {
  const seen = new Set<string>()
  return routes.filter((r) => {
    const k = routeKey(r)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}
