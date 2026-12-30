// light cards for « Ma flotte », built on the server; the player's data stays in the browser (lib/fleet/store,
// lib/wikelo/store)
import {
  CATEGORY_LABEL,
  conceptShips,
  contractImage,
  item,
  itemName,
  rewardItem,
  rewardShip,
  shipChart,
  shipImage,
  shipViews,
  ships,
  storeLti,
  upgrades,
  wikelo,
  wikeloFrench,
} from '../data'
import type { Ship } from '../ships/types'
import { cents, type LtiStart, type Prices } from '../ccu/model'
import { matchShip } from '../promos/match'
import { isConcept } from '../ships/concepts'
import { careerGlow, wikeloRank } from '../ui'
import { intlLocale, t } from '../../i18n/runtime'
import type { Order } from '../wikelo/progress'
import { gameName } from '@/lib/game-name'
import { wikeloItemPage } from '../links'
import { refFor } from '../compare/build'
import type { CompareRef } from '../compare/types'

export interface FleetCatShip {
  slug: string
  name: string
  maker: string | null
  size: number | null
  role: string | null
  cargo: number | null
  crew: number | null
  image: string | null
  // cut-out render for the fleet chart
  chart: string | null
  views: { top: string | null; side: string | null; front: string | null; angled: string | null } | null
  // metres
  length: number | null
  beam: number | null
  // cheapest in-game shop, aUEC
  price: number | null
  msrp: number | null
  // its sheet has something to change
  buildable: boolean
  cmp: CompareRef | null
  // sold but not in the game yet (CCU lists only)
  concept?: boolean
}

export interface WkItem {
  id: string
  name: string
  image: string | null
  // the ship, gun or ore sheet when there is one, else the object page
  href: string
}

export interface WkContract {
  id: string
  title: string
  reward: string
  category: string
  image: string | null
  rank: string | null
  orders: Order[]
  // reward ship, added to the fleet once handed in
  ship: string | null
  // the ship's career colour, as on the ship cards (amber for anything else)
  glow: string | null
}

export interface FleetCatalog {
  ships: FleetCatShip[]
  // store prices per ship slug, in cents, for the CCU chains
  prices: Prices
  pricesAt: string | null
  // USD to EUR reference rate
  eur: { rate: number; date: string } | null
  // store ships with lifetime insurance, to start a chain from
  lti: LtiStart[]
  contracts: WkContract[]
  items: Record<string, WkItem>
}

// `concepts` adds ships sold but not in the game yet (a pledged concept sits in the hangar, an upgrade can target one)
export function fleetShips({ concepts = false }: { concepts?: boolean } = {}): FleetCatShip[] {
  const game = ships().map(card)
  const extra = concepts ? conceptShips().map((s) => ({ ...card(s), price: null, buildable: false, cmp: null, concept: isConcept(s) })) : []
  return [...game, ...extra].sort((a, b) => a.name.localeCompare(b.name, intlLocale()))
}

function card(s: Ship): FleetCatShip {
  return {
    slug: s.slug,
    name: s.name,
    maker: s.manufacturer,
    size: s.size,
    role: t(s.role),
    cargo: s.cargo,
    crew: s.crew.max,
    image: shipImage(s),
    chart: shipChart(s),
    views: shipViews(s),
    length: s.dims?.length ?? null,
    beam: s.dims?.beam ?? null,
    price: s.buy.length ? Math.min(...s.buy.map((b) => b.price)) : null,
    msrp: s.msrp,
    buildable: s.kind === 'ship' && Boolean(s.weapons.length || s.components.length),
    cmp: refFor('ship', s.slug),
  }
}

// store upgrade prices (regular and warbond) and the sheet's msrp. Concepts are included, but the game's ships match
// first so a concept never takes a name the game already answers
export function shipPrices(): Prices {
  const all = ships()
  const out: Prices = {}
  for (const s of [...all, ...conceptShips()]) if (s.msrp != null) out[s.slug] = { std: null, wb: null, msrp: cents(s.msrp) }
  for (const u of upgrades().ships) {
    const hit = findShip(u.name)
    if (!hit) continue
    out[hit.slug] = { std: cents(u.std), wb: cents(u.wb), msrp: cents(hit.msrp) }
  }
  return out
}

const findShip = (name: string): Ship | null => matchShip(name, ships()) ?? matchShip(name, conceptShips())

// cheapest first
function ltiStarts(): LtiStart[] {
  return storeLti()
    .offers.flatMap((o) => {
      const hit = findShip(o.ship)
      const c = cents(o.price)
      return hit && c != null ? [{ slug: hit.slug, name: hit.name, cents: c, warbond: o.warbond, url: o.url, live: o.live, lastSeen: o.lastSeen }] : []
    })
    .sort((a, b) => a.cents - b.cents)
}

export function fleetCatalog({ concepts = false }: { concepts?: boolean } = {}): FleetCatalog {
  const list = fleetShips({ concepts })
  const items: Record<string, WkItem> = {}
  const contracts = wikelo().contracts.map((c) => {
    for (const o of c.orders)
      items[o.id] ??= { id: o.id, name: t(itemName(o.id, o.name)), image: item(o.id)?.image ?? null, href: wikeloItemPage(item(o.id) ?? o) }
    const ship = rewardShip(c)
    const reward = rewardItem(c)
    return {
      id: c.id,
      title: t(wikeloFrench(c)?.title ?? c.name),
      reward: ship?.name ?? gameName(reward?.name ?? c.rewards[0]?.name ?? c.name, reward?.nameFr),

      category: t(CATEGORY_LABEL[c.category]),
      image: contractImage(c),
      rank: c.reputationMin ? wikeloRank(c.reputationMin) : null,
      orders: c.orders.map((o) => ({ id: o.id, quantity: o.quantity, unit: o.unit })),
      ship: ship?.slug ?? null,
      glow: ship ? careerGlow(ship.career) : null,
    }
  })
  return { ships: list, prices: shipPrices(), pricesAt: upgrades().updatedAt, eur: upgrades().eur ?? null, lti: ltiStarts(), contracts, items }
}
