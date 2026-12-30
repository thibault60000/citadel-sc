// server side: a ship's stock parts matched to the catalogue, and what can replace them
import { cartOffers } from '../cart/offers'
import type { CartItem } from '../cart/types'
import { components, hasPortData, miningGear, portPart, salvageGear, shipPorts, ships } from '../data'
import { blueprintHref, splitShop } from '../links'
import type { CompareRef } from '../compare/types'
import { miningHeadRef, partRef } from '../compare/score'
import type { MiningLaser } from '../mining/gear-types'
import { kilonewtons, pct, salvageHref } from '../salvage/gear'
import type { SalvageModule, TractorBeam } from '../salvage/gear-types'
import type { PartStats, PartType, ShipComponent } from '../play/types'
import { ORD_LABEL, rackOf, rackOfStock, SIGNAL_LABEL } from './ordnance'
import { isPartPort, slotRange, slotSubs } from './ports'
import type { LoadoutItem, Ship } from './types'
import { intlLocale, t } from '../../i18n/runtime'

// ships.json component groups -> catalogue types that have shops
export const SLOT_TYPE: Record<string, PartType> = {
  Générateurs: 'power',
  Refroidisseurs: 'cooler',
  Boucliers: 'shield',
  'Moteur quantique': 'quantum',
  Radar: 'radar',
}

export const slotId = (type: string, it: LoadoutItem) => `${type}|${it.name}|${it.size}|${it.uuid ?? ''}`

// mining heads, salvage beams and scraper modules come from their own equipment catalogues
export type SlotType = PartType | 'mining' | 'beam' | 'module'

export interface PartView {
  slug: string
  // page, when not /components/<slug>
  href?: string
  name: string
  maker: string | null
  size: number
  grade: string | null
  class: string | null
  image: string | null
  stats: PartStats
  // cheapest shop price, null when nobody sells it
  price: number | null
  // ship parts only; none for an event edition or a npc part
  from?: PartFrom
  cart: CartItem | null
  // comparator card and blueprint page, when it has them (components/item-menu.tsx)
  compare?: CompareRef | null
  plan?: string | null
}

export interface Slot {
  // `<type>|<stock name>|<size>|<uuid>`
  id: string
  type: SlotType
  stock: PartView | null
  options: PartView[]
}

export type PartFrom = 'shop' | 'craft' | 'ship' | 'none'

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

let index: Map<string, ShipComponent> | null = null
// game uuid first, since namesakes (the Idris M guns, each ship's Glacis) do not share their stats
export function findPart(type: PartType, it: LoadoutItem): ShipComponent | undefined {
  if (!index) {
    index = new Map()
    // the catalogue lists the sold part and the base one before their copies, so the first namesake wins
    for (const c of components().components) {
      for (const n of [c.name, ...(c.aka ?? [])]) {
        const k = `${c.type}|${norm(n)}|${c.size}`
        if (!index.has(k)) index.set(k, c)
      }
      if (c.uuid) index.set(`${c.type}|${c.uuid}|${c.size}`, c)
    }
  }
  const { name, size } = it
  const n = norm(name)
  return (
    (it.uuid ? index.get(`${type}|${it.uuid}|${size ?? 0}`) : undefined) ??
    index.get(`${type}|${n}|${size ?? 0}`) ??
    // ships.json sometimes drops the maker's prefix or the trailing "Cannon"/"Repeater"
    components().components.find((c) => c.type === type && c.size === size && (norm(c.name).startsWith(n) || n.startsWith(norm(c.name))))
  )
}

function view(c: ShipComponent, ship: Ship | null): PartView {
  const offers = cartOffers(c.shops.map((s) => ({ place: s.place, system: s.system, price: s.price, shop: s.shop })))
  const plan = blueprintHref(c.name)
  return {
    slug: c.slug,
    name: c.name,
    maker: c.maker,
    size: c.size,
    grade: c.grade,
    class: c.class,
    image: c.image ?? null,
    stats: c.stats ?? {},
    price: offers[0]?.price ?? null,
    cart:
      offers.length && ship
        ? { key: `component:${c.slug}`, kind: 'component', name: c.name, href: `/components/${c.slug}`, image: c.image ?? null, offers, for: ship.name }
        : null,
    compare: partRef({ slug: c.slug, name: c.name, image: c.image ?? null }, c.type),
    plan,
    from: c.shops.length ? 'shop' : plan ? 'craft' : stockOn(ship?.kind ?? 'ship').has(c.slug) ? 'ship' : 'none',
  }
}

// stock parts of the ships a player can own; ground vehicles count every vehicle's (Vanduul ones are npc only)
const owned = new Map<string, Set<string>>()
function stockOn(kind: Ship['kind']): Set<string> {
  const key = kind === 'ship' ? 'ship' : 'vehicle'
  let set = owned.get(key)
  if (set) return set
  set = new Set()
  for (const s of ships()) {
    if (s.manufacturer === 'Vanduul Clans' || (key === 'ship' && s.kind !== 'ship')) continue
    for (const it of s.weapons) {
      const p = findPart('gun', it)
      if (p) set.add(p.slug)
    }
    for (const it of s.missiles) {
      const p = findPart('missile', it)
      if (p) set.add(p.slug)
    }
    for (const g of s.components)
      if (SLOT_TYPE[g.type])
        for (const it of g.items) {
          const p = findPart(SLOT_TYPE[g.type], it)
          if (p) set.add(p.slug)
        }
  }
  owned.set(key, set)
  return set
}

// sold in a shop, then stock on an ownable ship, then the rest; within each, best main stat first
const tier = (c: ShipComponent, kind: Ship['kind']) => (c.shops.length > 0 ? 0 : stockOn(kind).has(c.slug) ? 1 : 2)
export const byChoice = (main: keyof PartStats, kind: Ship['kind']) => (a: ShipComponent, b: ShipComponent) =>
  tier(a, kind) - tier(b, kind) || ((b.stats?.[main] as number) ?? 0) - ((a.stats?.[main] as number) ?? 0) || a.name.localeCompare(b.name)

// one entry per name: the stock part, else the one sold in shops, else the first
export function oncePerName(fits: ShipComponent[], stock: ShipComponent | undefined): ShipComponent[] {
  const byName = new Map<string, ShipComponent>()
  for (const c of fits) {
    const had = byName.get(c.name)
    if (!had || (had.slug !== stock?.slug && (c.slug === stock?.slug || (!had.shops.length && c.shops.length)))) byName.set(c.name, c)
  }
  return fits.filter((c) => byName.get(c.name) === c)
}

export const MAIN_STAT: Record<PartType, keyof PartStats> = {
  shield: 'hp',
  power: 'segments',
  cooler: 'coolant',
  quantum: 'qSpeed',
  radar: 'aimMax',
  gun: 'dps',
  missile: 'oDmg',
}

// a stock part's hover card; rows are in French
interface PartInfo {
  slug: string
  maker: string | null
  grade: string | null
  class: string | null
  kind: string | null
  image: string | null
  rows: [string, string][]
}
const ROWS: Record<PartType, [keyof PartStats, string, string, number][]> = {
  shield: [
    ['hp', 'Points de bouclier', '', 0],
    ['regen', 'Régénération', '/s', 0],
  ],
  power: [['segments', 'Segments d’énergie', '', 0]],
  cooler: [['coolant', 'Refroidissement', '', 0]],
  quantum: [
    ['qSpeed', 'Vitesse quantique', ' Mm/s', 1],
    ['qSpool', 'Mise en route', ' s', 1],
    ['qFuel', 'Consommation', '', 4],
  ],
  radar: [
    ['aimMax', 'Assistance de visée', ' m', 0],
    ['aimMin', 'Assistance dès', ' m', 0],
  ],
  gun: [
    ['dps', 'Dégâts / seconde', '', 0],
    ['alpha', 'Dégâts par tir', '', 1],
    ['range', 'Portée', ' m', 0],
  ],
  missile: [
    ['oDmg', 'Dégâts', '', 0],
    ['oLock', 'Verrouillage', ' s', 1],
    ['oLockRange', 'Portée de verrouillage', ' m', 0],
    ['oSpeed', 'Vitesse', ' m/s', 0],
    ['oRadius', 'Rayon d’explosion', ' m', 1],
  ],
}
const fr = (v: number, digits: number) => v.toLocaleString(intlLocale(), { maximumFractionDigits: digits })
// type-specific stats first
export function partRows(c: ShipComponent): [string, string][] {
  const st = c.stats ?? {}
  const rows: [string, string][] = []
  if (st.oSignal) rows.push([t('Guidage'), t(SIGNAL_LABEL[st.oSignal] ?? st.oSignal)])
  for (const [k, label, unit, digits] of [...ROWS[c.type], ['em', 'Signature EM', '', 0] as const, ['health', 'Résistance', ' PV', 0] as const]) {
    const v = st[k]
    if (typeof v === 'number' && v > 0) rows.push([t(label), `${fr(v, digits)}${unit}`])
  }
  return rows
}

export function partInfo(type: PartType, it: LoadoutItem): PartInfo | null {
  const c = findPart(type, it)
  if (!c) return null
  return { slug: c.slug, maker: c.maker, grade: c.grade, class: c.class, kind: partKind(c), image: c.image ?? null, rows: partRows(c) }
}

// a gun's kind of damage, or « Torpille · guidage infrarouge »
export function partKind(c: ShipComponent): string | null {
  const st = c.stats ?? {}
  if (st.ord)
    return [t(ORD_LABEL[st.ord]), st.oSignal ? t('guidage {signal}', { signal: t(SIGNAL_LABEL[st.oSignal] ?? st.oSignal).toLowerCase() }) : null]
      .filter(Boolean)
      .join(' · ')
  return t(st.damage ?? null)
}

const stockOf = (s: Ship, type: PartType): LoadoutItem[] =>
  type === 'gun' ? s.weapons : type === 'missile' ? s.missiles : (s.components.find((g) => SLOT_TYPE[g.type] === type)?.items ?? [])

// same type and size; for a rack the same kind of rack (a bomb bay takes bombs, a ground launcher its missiles, the
// others missiles and torpedoes). scope is what the slot's ports take (ports.ts); without it (a ship missing from the
// game files) the part must have exactly the stock size
interface Scope {
  lo: number
  hi: number
  subs: string[]
}
export function fits(c: ShipComponent, type: PartType, it: LoadoutItem, ship: Ship, stock: ShipComponent | undefined, scope?: Scope | null): boolean {
  if (c.type !== type) return false
  // a part missing from the game files (retired, a leftover) fits no port
  if (hasPortData() && c.uuid != null && !portPart(c.uuid)) return false
  const sub = portPart(c.uuid)?.sub
  if (scope) {
    if (c.size < scope.lo || c.size > scope.hi) return false
    // a part of another sub type (a rocket pod in a gun port) fits none of the ports
    if (scope.subs.length && sub && !scope.subs.includes(sub)) return false
  } else {
    if (c.size !== it.size) return false
    // for a ship missing from the game files, the stock part's sub type stands for the port's
    const own = portPart(stock?.uuid)?.sub
    if (own && sub && own !== sub) return false
  }
  // some guns are made for one ship or one place on it (the Vanguard's GVSR repeater, the Wolf's Axiom L-22). The game
  // tags them and the port asks for tags; the ship, the port and the stock part give the tags a part may need
  if ((it.need ?? []).some((tag) => !c.tags?.includes(tag))) return false
  if (c.req?.length) {
    const given = new Set([...(ship.portTags ?? []), ...(it.need ?? []), ...(stock?.req ?? [])])
    if (c.req.some((tag) => !given.has(tag))) return false
  }
  if (type !== 'missile') return true
  return rackOf(c.stats?.ord) === rackOfStock(it, ship.kind !== 'ship', stock?.stats)
}

export function shipsWithPart(c: ShipComponent): { ship: Ship; count: number }[] {
  const out: { ship: Ship; count: number }[] = []
  for (const s of ships()) {
    const stock = stockOf(s, c.type)
    const n = stock.filter((it) => it.size === c.size && findPart(c.type, it)?.slug === c.slug).reduce((a, it) => a + (it.count || 1), 0)
    if (n) out.push({ ship: s, count: n })
  }
  return out.sort((a, b) => b.count - a.count || a.ship.name.localeCompare(b.ship.name))
}

function laserView(l: MiningLaser, ship: Ship): PartView {
  const offers = cartOffers(l.shops.map((s) => ({ place: s.name, system: s.system ?? '', price: s.price, shop: splitShop(s.name).shop ?? undefined })))
  const pick = (v: number | null | undefined) => (v == null ? undefined : v)
  const stats: PartStats = {
    mPower: pick(l.powerMax),
    mExtract: pick(l.extractPower),
    mRange: pick(l.optimalRange),
    mModules: l.moduleSlots,
    mResist: pick(l.resistance),
    mInstab: pick(l.instability),
    mWindow: pick(l.optimalWindow),
  }
  for (const k of Object.keys(stats) as (keyof PartStats)[]) if (stats[k] === undefined) delete stats[k]
  const href = `/mining/gear/${l.slug}`
  return {
    slug: l.slug,
    href,
    name: l.name,
    maker: l.manufacturer,
    size: l.size,
    grade: null,
    class: null,
    image: l.image,
    stats,
    price: offers[0]?.price ?? l.price ?? null,
    cart: offers.length ? { key: `mining:${l.slug}`, kind: 'mining', name: l.name, href, image: l.image, offers, for: ship.name } : null,
    compare: miningHeadRef(l),
    plan: blueprintHref(l.name),
  }
}

// stock heads of a mining ship or vehicle, with same-size heads sold in game, most powerful first
function miningSlots(ship: Ship): Slot[] {
  const gear = miningGear()
  const vehicle = gear.vehicles.find((v) => v.slug === ship.slug)
  if (!vehicle) return []
  return vehicle.heads.map((h) => {
    const stock = gear.lasers.find((l) => l.slug === h.stock) ?? null
    const options = gear.lasers
      .filter((l) => l.size === h.size && l.slug !== stock?.slug && l.shops.length)
      .map((l) => laserView(l, ship))
      .sort((a, b) => (b.stats.mPower ?? 0) - (a.stats.mPower ?? 0) || (a.price ?? 0) - (b.price ?? 0))
    return { id: `mining|${h.stockName ?? ''}|${h.size}|`, type: 'mining' as const, stock: stock ? laserView(stock, ship) : null, options }
  })
}

function salvageView(x: TractorBeam | SalvageModule, ship: Ship, stats: PartStats): PartView {
  const offers = cartOffers(x.shops.map((s) => ({ place: s.name, system: s.system ?? '', price: s.price, shop: splitShop(s.name).shop ?? undefined })))
  for (const k of Object.keys(stats) as (keyof PartStats)[]) if (!stats[k]) delete stats[k]
  const href = salvageHref(x.slug)
  return {
    slug: x.slug,
    href,
    name: x.name,
    maker: x.manufacturer,
    size: 'size' in x ? x.size : 1,
    grade: null,
    class: null,
    image: x.image,
    stats,
    price: offers[0]?.price ?? x.price ?? null,
    cart: offers.length ? { key: `component:${x.slug}`, kind: 'component', name: x.name, href, image: x.image, offers, for: ship.name } : null,
    plan: blueprintHref(x.name),
  }
}
const beamView = (b: TractorBeam, ship: Ship) =>
  salvageView(b, ship, {
    sForce: kilonewtons(b.force) ?? undefined,
    sRange: b.range ?? undefined,
    sAngle: b.angle ?? undefined,
    sTether: b.tether ?? undefined,
  })
const moduleView = (m: SalvageModule, ship: Ship) =>
  salvageView(m, ship, { sSpeed: pct(m.speed) ?? undefined, sRadius: pct(m.radius) ?? undefined, sEff: pct(m.efficiency) ?? undefined })

// tractor beams (same size, strongest first) and salvage head modules (any module goes in any module slot)
function salvageSlots(ship: Ship): Slot[] {
  const gear = salvageGear()
  const out: Slot[] = []
  const norm = (n: string) => n.toLowerCase()
  for (const it of ship.utility) {
    const beam = gear.beams.find((b) => norm(b.name) === norm(it.name))
    if (beam) {
      const options = gear.beams
        .filter((b) => b.size === beam.size && b.slug !== beam.slug && b.shops.length)
        .map((b) => beamView(b, ship))
        .sort((a, b) => (b.stats.sForce ?? 0) - (a.stats.sForce ?? 0) || (a.price ?? 0) - (b.price ?? 0))
      out.push({ id: `beam|${it.name}|${it.size}|`, type: 'beam', stock: beamView(beam, ship), options })
      continue
    }
    const mod = gear.modules.find((m) => norm(m.name) === norm(it.name))
    if (mod) {
      const options = gear.modules
        .filter((m) => m.slug !== mod.slug && m.shops.length)
        .map((m) => moduleView(m, ship))
        .sort((a, b) => (a.stats.sSpeed ?? 0) - (b.stats.sSpeed ?? 0) || (a.price ?? 0) - (b.price ?? 0))
      out.push({ id: `module|${it.name}|${it.size}|`, type: 'module', stock: moduleView(mod, ship), options })
    }
  }
  return out
}

// every part a slot's ports take, sold or not (PartView.from says how to get it), in the build's order (builder.ts)
export function upgradesFor(ship: Ship): Slot[] {
  const slots: { type: PartType; it: LoadoutItem }[] = [
    ...ship.components.flatMap((g) => (SLOT_TYPE[g.type] ? g.items.map((it) => ({ type: SLOT_TYPE[g.type], it })) : [])),
    ...ship.weapons.map((it) => ({ type: 'gun' as PartType, it })),
    ...ship.missiles.map((it) => ({ type: 'missile' as PartType, it })),
  ]
  const all = components().components
  const ports = shipPorts(ship.className).filter(isPartPort)
  return slots
    .filter((s) => s.it.size)
    .map(({ type, it }): Slot => {
      const stock = findPart(type, it)
      // sizes and sub types the slot's ports take, as the build reads them
      const open = it.uuid ? ports.filter((p) => p.cat === type && p.item === it.uuid && p.editable) : []
      const range = slotRange(open, it.size ?? 0)
      const scope = range ? { ...range, subs: slotSubs(open) } : null
      const options = oncePerName(all.filter((c) => fits(c, type, it, ship, stock, scope)).sort(byChoice(MAIN_STAT[type], ship.kind)), stock)
        .filter((c) => c.slug !== stock?.slug)
        .map((c) => view(c, ship))
      return { id: slotId(type, it), type, stock: stock ? view(stock, ship) : null, options }
    })
    .concat(miningSlots(ship), salvageSlots(ship))
}
