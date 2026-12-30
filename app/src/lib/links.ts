// name -> page: every place, world, ship, item or ore shown by name links to its page when there is one.
// Server only (reads the snapshots); client components get the hrefs as props
import {
  calendar,
  components,
  crafting,
  gear,
  gearSets,
  guides,
  itemUsage,
  mining,
  miningGear,
  missions,
  rewardShip,
  ships,
  starmap,
  trade,
  wikelo,
} from './data'
import type { Contract } from './wikelo/types'
import { weaponFinder } from './crafting/match'
import type { StarmapFile } from './starmap/types'
import { shipUrlSlug } from '@/lib/ships/url'
import { gameName } from './game-name'
import { salvageHref, salvageList } from './salvage/gear'

// "Rod's Fuel 'N Supplies", "Area18", "Dudley & Daughters", "HydrogÈne": one key whatever the spelling
const nameKey = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '')

interface PlaceRef {
  href: string
  name: string
  system: string
}

type Index = ReturnType<typeof build>
let built: Index | null = null
const index = () => (built ??= build())

// every name a place or world goes by -> its page, built from the site's star map or the one a fetch script writes
/** @public used by the data repo (la-citadelle-donnees) */
export function placeIndex(map: Pick<StarmapFile, 'bodies' | 'places'>): (name: string | null | undefined, system?: string | null) => PlaceRef | null {
  // places and worlds can share a key ("Nyx Gateway" exists in two systems), so keep every candidate
  const places = new Map<string, PlaceRef[]>()
  const putPlace = (k: string, v: PlaceRef) => {
    if (!k) return
    const list = places.get(k) ?? []
    if (!list.some((x) => x.href === v.href)) list.push(v)
    places.set(k, list)
  }
  for (const b of map.bodies) {
    const v = { href: `/map/${b.slug}`, name: b.name, system: b.system }
    putPlace(nameKey(b.name), v)
    // English belt and ring names ("Glaciem Ring" is the slug of "Anneau de Glaciem")
    putPlace(nameKey(b.slug), v)
    // "Lagrange B", "Pyro Deep Space Asteroids", a facility on its ground
    for (const a of b.aliases ?? []) putPlace(nameKey(a), v)
  }
  for (const p of map.places) {
    const v = { href: `/map/${p.slug}`, name: p.name, system: p.system }
    putPlace(nameKey(p.name), v)
    putPlace(nameKey(p.slug), v)
    // "Nyx Gateway (Stanton)" is sold as "Nyx Gateway" in Stanton, "Checkmate Station" as "Checkmate"
    putPlace(nameKey(p.name.replace(/\s*\([^)]*\)$/, '')), v)
    putPlace(nameKey(p.name.replace(/\s+Station$/, '')), v)
    // lagrange stations go by their code in shop names: "Platinum Bay - ARC-L1"
    const code = p.name.match(/^([A-Z]{3}-L\d)\s/)?.[1]
    if (code) putPlace(nameKey(code), v)
    // "Green Imperial Housing Exchange", "PYR3 L1", "August Dunlow Spaceport"
    for (const a of p.aliases ?? []) putPlace(nameKey(a), v)
  }
  return (name, system) => resolvePlace(places, name, system)
}

function build() {
  const at = placeIndex(starmap())

  // one entry per key, the first wins
  const one = <T>() => {
    const m = new Map<string, T>()
    return {
      m,
      put: (name: string | null | undefined, v: T) => {
        const k = name ? nameKey(name) : ''
        if (k && !m.has(k)) m.set(k, v)
      },
    }
  }

  const ship = one<{ href: string; name: string }>()
  for (const s of ships()) {
    const v = { href: `/ships/${shipUrlSlug(s.slug)}`, name: s.name }
    ship.put(s.name, v)
    ship.put(s.nameEn, v)
  }
  // without the maker ("Mantis", "Terrapin Medic"), when only one ship goes by it
  const shorts = new Map<string, string[]>()
  for (const s of ships()) {
    const k = shipShort(s)
    if (k) shorts.set(k, [...(shorts.get(k) ?? []), s.slug])
  }
  for (const [k, slugs] of shorts) if (slugs.length === 1) ship.put(k, { href: `/ships/${shipUrlSlug(slugs[0])}`, name: k })

  const kit = one<{ href: string; name: string }>()
  const mg = miningGear()
  for (const x of [...mg.lasers, ...mg.modules, ...mg.gadgets, ...mg.pods, ...mg.handTools]) {
    const v = { href: `/mining/gear/${x.slug}`, name: x.name }
    kit.put(x.name, v)
    kit.put(shortGear(x.name), v)
  }
  for (const x of salvageList()) {
    const v = { href: salvageHref(x.slug), name: x.name }
    kit.put(x.name, v)
    kit.put(shortGear(x.name), v)
  }

  const item = one<{ href: string; name: string }>()
  for (const g of gear()) {
    const v = {
      href: `/gear/${g.slug}`,
      get name() {
        return gameName(g.name, g.nameFr)
      },
    }
    item.put(g.name, v)
    item.put(g.nameFr, v)
    // wikelo and contracts say "Antium Armor Arms" for "Antium Arms"
    item.put(g.name.replace(/\bArmor\s+/g, ''), v)
  }
  // a magazine, battery or rocket: the gun it goes in ("Vendetta HMG Magazine (1000 Cap)", "Boomtube Rocket")
  const gun = weaponFinder(gear())
  const weaponOf = (name: string) => {
    const g = gun(name)
    return g ? `/gear/${g.slug}` : null
  }
  const sets = one<{ href: string; name: string }>()
  for (const s of [...gearSets('armor'), ...gearSets('weapon')]) sets.put(s.family, { href: `/gear/set/${s.slug}`, name: s.family })

  // ship parts and guns link to their page before a blueprint of the same name
  const part = one<{ href: string; name: string }>()
  const parts = components().components
  for (const c of parts) part.put(c.name, { href: `/components/${c.slug}`, name: c.name })
  // the names the sources gave it before ("Singe-1", "Liberator"), after the shown ones so these win
  for (const c of parts) for (const n of c.aka ?? []) part.put(n, { href: `/components/${c.slug}`, name: c.name })

  const plan = one<{ href: string; name: string }>()
  for (const b of crafting().blueprints) {
    const v = {
      href: `/crafting/${b.slug}`,
      get name() {
        return gameName(b.name, b.nameFr)
      },
    }
    plan.put(b.name, v)
    plan.put(b.nameFr, v)
  }
  // the part a blueprint makes, under the parts list name ("Singe-1" for "Singe Cannon (S1)"), and the other way round
  for (const b of crafting().blueprints) {
    const c = b.partSlug ? parts.find((x) => x.slug === b.partSlug) : undefined
    if (!c) continue
    plan.put(c.name, {
      href: `/crafting/${b.slug}`,
      get name() {
        return gameName(b.name, b.nameFr)
      },
    })
    part.put(b.name, { href: `/components/${c.slug}`, name: c.name })
  }

  const ore = one<{ href: string; name: string }>()
  for (const o of mining().ores) {
    const v = { href: `/minerals/${o.slug}`, name: o.name }
    ore.put(o.name, v)
    ore.put(o.nameEn, v)
  }
  for (const o of mining().ores) {
    const v = { href: `/minerals/${o.slug}`, name: o.name }
    ore.put(o.name.replace(/\s*\(brut\)$/i, ''), v)
    ore.put(o.nameEn.replace(/\s*\((raw|ore)\)$/i, ''), v)
  }

  const goods = one<{ href: string; name: string }>()
  for (const c of trade().commodities) {
    const v = { href: `/trade/${c.slug}`, name: c.name }
    goods.put(c.name, v)
    goods.put(c.nameEn, v)
  }

  const wk = wikelo()
  const wkItem = one<{ href: string; name: string }>()
  for (const i of Object.values(wk.items)) {
    // its sheet when it has one (read lazily, the index is still being built)
    const v = {
      get href() {
        return wikeloItemPage(i)
      },
      get name() {
        return gameName(i.name, i.nameFr)
      },
    }
    wkItem.put(i.name, v)
    wkItem.put(i.nameFr, v)
  }
  const wkDeal = one<{ href: string; name: string }>()
  for (const c of wk.contracts) wkDeal.put(c.name, { href: `/wikelo/${c.id}`, name: c.name })

  const job = one<{ href: string; name: string }>()
  for (const m of missions().missions) {
    const v = { href: `/contracts/${m.id}`, name: m.title }
    job.put(m.titleEn, v)
    job.put(m.title, v)
  }

  const event = one<{ href: string; name: string }>()
  for (const g of guides()) {
    const v = { href: `/events/guide/${g.key}`, name: g.name }
    event.put(g.name, v)
    event.put(g.missionsEvent, v)
  }
  // events without a guide link to the calendar, and the contested zones for their rewards
  for (const e of calendar()) event.put(e.name, { href: '/events', name: e.name })
  event.put('IAE', { href: '/events', name: 'IAE' })
  event.put('Contested Zone', { href: '/contested-zones', name: 'Zones contestées' })

  return {
    at,
    weaponOf,
    ship: ship.m,
    kit: kit.m,
    item: item.m,
    sets: sets.m,
    part: part.m,
    plan: plan.m,
    ore: ore.m,
    goods: goods.m,
    wkItem: wkItem.m,
    wkDeal: wkDeal.m,
    job: job.m,
    event: event.m,
  }
}

// "Argo MOLE" -> "MOLE", "Greycat ROC" -> "ROC", "Anvil Terrapin Medic" -> "Terrapin Medic"
function shipShort(s: { name: string; manufacturer: string | null; makerCode: string | null }): string | null {
  const [first, ...rest] = s.name.split(' ')
  const maker = [s.manufacturer?.split(' ')[0], s.makerCode].filter(Boolean).map((x) => x!.toLowerCase())
  return rest.length && maker.includes(first.toLowerCase()) ? rest.join(' ') : null
}

// "Helix I Mining Laser" -> "Helix I", "Surge Module" -> "Surge"
export const shortGear = (name: string) => name.replace(/\s+(Mining Laser|Module|Mining Attachment)$/, '')

// ---------------------------------------------------------------- places --

function pickPlace(list: PlaceRef[] | undefined, system?: string | null): PlaceRef | null {
  if (!list?.length) return null
  if (list.length === 1) return list[0]
  const sys = system ? list.filter((x) => x.system.toLowerCase() === system.toLowerCase()) : []
  // two places of the same name and no system (or the same one, Jumptown) to tell them apart: better no link than a wrong one
  return sys.length === 1 ? sys[0] : null
}

// the ways a place is written around the site, from the most to the least literal
function spellings(raw: string): string[] {
  const s = raw.trim()
  const out = [s]
  // "Pyro V-a (Ignis)": the world is the name in brackets, "Pyro Belt (Warm 1)": the part before
  const inner = s.match(/\(([^)]+)\)\s*$/)?.[1]
  if (inner) out.push(inner, s.replace(/\s*\([^)]*\)\s*$/, ''))
  // shop terminals: "Refinery Shop - Ruin Station", "Tammany and Sons - Metro Center - Lorville"
  const parts = s.split(/\s+-\s+/)
  if (parts.length > 1) out.push(parts[parts.length - 1], parts.slice(1).join(' - '))
  // "Checkmate Clinic", "Orbituary Entrance", "Aberdeen Cave", "Deakins Research Outpost", "Shady Glen Farms"
  const bare = s.replace(/\s+(Clinic|Entrance|Refinery|Cave|Caves|Lobby|Derelict Outpost|Outpost|Farms?)$/i, '')
  if (bare !== s) out.push(bare)
  return out
}

export const placeRef = (name: string | null | undefined, system?: string | null): PlaceRef | null => index().at(name, system)

function resolvePlace(places: Map<string, PlaceRef[]>, name: string | null | undefined, system?: string | null): PlaceRef | null {
  if (!name) return null
  const tries = spellings(name)
  if (system)
    for (const t of tries) {
      const hit = pickPlace(places.get(nameKey(`${t} (${system})`)), system)
      if (hit) return hit
    }
  for (const t of tries) {
    const hit = pickPlace(places.get(nameKey(t)), system)
    if (hit) return hit
  }
  // the place at the end of a longer label: "CenterMass Area 18", "Equipment Contested Zone Checkmate"
  for (const t of tries) {
    const words = t.split(/\s+/)
    for (let i = 1; i < words.length; i++) {
      const k = nameKey(words.slice(i).join(' '))
      if (k.length < 5) break
      const hit = pickPlace(places.get(k), system)
      if (hit) return hit
    }
  }
  return null
}

export const placeHref = (name: string | null | undefined, system?: string | null) => placeRef(name, system)?.href ?? null

// "Refinery Shop - Ruin Station" -> shop "Refinery Shop", location "Ruin Station"
export function splitShop(name: string): { shop: string | null; location: string } {
  const parts = name.split(/\s+-\s+/)
  if (parts.length < 2) return { shop: null, location: name }
  return { shop: parts[0], location: parts[parts.length - 1] }
}

// ----------------------------------------------------------------- things --

const get = (m: Map<string, { href: string }>, name: string | null | undefined) => (name ? (m.get(nameKey(name))?.href ?? null) : null)

export const shipHref = (name: string | null | undefined) => get(index().ship, name)
export const miningHref = (name: string | null | undefined) => get(index().kit, name)
export const gearHref = (name: string | null | undefined) => get(index().item, name) ?? get(index().sets, name) ?? (name ? index().weaponOf(name) : null)
export const blueprintHref = (name: string | null | undefined) => get(index().plan, name)
export const partHref = (name: string | null | undefined) => get(index().part, name)
export const oreHref = (name: string | null | undefined) => get(index().ore, name)
export const commodityHref = (name: string | null | undefined) => get(index().goods, name)
const wikeloItemHref = (name: string | null | undefined) => get(index().wkItem, name)
export const wikeloContractHref = (name: string | null | undefined) => get(index().wkDeal, name)
export const missionHref = (name: string | null | undefined) => get(index().job, name)
export const eventHref = (name: string | null | undefined) => get(index().event, name)

// any kind of object, the most specific page first
export const itemHref = (name: string | null | undefined) =>
  miningHref(name) ?? shipHref(name) ?? gearHref(name) ?? partHref(name) ?? blueprintHref(name) ?? oreHref(name) ?? commodityHref(name) ?? wikeloItemHref(name)

// the names a wikelo object may go by elsewhere: "Jaclium (Ore)" is the ore, "Mirai Pulse Wikelo Special" the Pulse
export const twinNames = (name: string, nameFr?: string | null) =>
  [name, nameFr, name.replace(/\s*\((ore|raw)\)$/i, ''), name.replace(/\s+Wikelo(\s+\w+)?\s+Special$/i, '')].filter(
    (n, i, all): n is string => Boolean(n) && all.indexOf(n) === i,
  )

// the dedicated sheet a Wikelo object already has for the very same thing (a ship, gun or armour piece, ship part,
// mining gear, ore), where it is shown instead of as an « object ». A gun's magazine or rocket is no twin of the gun
export function itemTwin(name: string, nameFr?: string | null, id?: string): string | null {
  // a ship Wikelo only hands out is its special version, when the game has one
  if (id) {
    const deals = wikelo().contracts
    const given = deals.find((c) => c.rewards.some((r) => r.id === id && r.unit !== 'blueprint'))
    const asked = deals.some((c) => c.orders.some((o) => o.id === id))
    const special = given && !asked ? rewardShip(given) : undefined
    if (special?.wikelo) return `/ships/${shipUrlSlug(special.slug)}`
  }
  const ix = index()
  for (const n of twinNames(name, nameFr)) {
    const href = shipHref(n) ?? miningHref(n) ?? get(ix.item, n) ?? partHref(n) ?? oreHref(n)
    if (href) return href
  }
  return null
}

// a Wikelo object's sheet when it has one, else its object page
export function wikeloItemPage(it: { id: string; name: string; nameFr?: string | null }): string {
  return itemTwin(it.name, it.nameFr, it.id) ?? `/items/${it.id}`
}

// Wikelo trades asking for or handing out what a sheet shows, by its address
let tradesByPage: Map<string, string[]> | null = null
export function wikeloTradesAt(href: string): { asks: Contract[]; gives: Contract[] } {
  if (!tradesByPage) {
    tradesByPage = new Map()
    for (const it of Object.values(wikelo().items)) {
      const own = itemTwin(it.name, it.nameFr, it.id)
      if (own) tradesByPage.set(own, [...(tradesByPage.get(own) ?? []), it.id])
    }
  }
  const ids = tradesByPage.get(href) ?? []
  const uniq = (list: Contract[]) => [...new Map(list.map((c) => [c.id, c])).values()]
  return {
    asks: uniq(ids.flatMap((id) => itemUsage(id).asks)),
    gives: uniq(ids.flatMap((id) => itemUsage(id).gives)),
  }
}

// a raw material or a cargo: the ore page tells how to get it, the commodity page where to trade it
export const goodsHref = (name: string | null | undefined) => oreHref(name) ?? commodityHref(name) ?? itemHref(name)

// ------------------------------------------------------------- free text --

// names worth spotting in hand-written text (ships, mining gear, armour sets, ores, worlds, places);
// case sensitive, whole words only, never common French words
const SKIP = new Set(['Or', 'Fer', 'Glace', 'Rappel', 'Blade', 'Talon', 'Focus'])

let terms: { re: RegExp; href: Map<string, string> } | null = null

function textTerms() {
  if (terms) return terms
  const href = new Map<string, string>()
  const seen = new Map<string, number>()
  const add = (t: string | null | undefined, h: string) => {
    if (!t || t.length < 3 || SKIP.has(t) || !/[A-Z]/.test(t)) return
    seen.set(t, (seen.get(t) ?? 0) + (href.get(t) === h ? 0 : 1))
    if (!href.has(t)) href.set(t, h)
  }
  for (const s of ships()) {
    const h = `/ships/${shipUrlSlug(s.slug)}`
    add(s.name, h)
    add(shipShort(s), h)
  }
  const mg = miningGear()
  for (const x of [...mg.lasers, ...mg.modules, ...mg.gadgets, ...mg.pods, ...mg.handTools]) {
    add(x.name, `/mining/gear/${x.slug}`)
    add(shortGear(x.name), `/mining/gear/${x.slug}`)
  }
  for (const x of salvageList()) {
    add(x.name, salvageHref(x.slug))
    add(shortGear(x.name), salvageHref(x.slug))
  }
  for (const s of gearSets('armor')) if (s.family.length >= 5) add(s.family, `/gear/set/${s.slug}`)
  for (const o of mining().ores) {
    add(o.name, `/minerals/${o.slug}`)
    const base = o.name.replace(/\s*\(brut\)$/i, '')
    if (base.length >= 5) add(base, `/minerals/${o.slug}`)
  }
  const { bodies, places } = starmap()
  for (const b of bodies) {
    add(b.name, `/map/${b.slug}`)
    // the game writes "microTech"
    if (/^[A-Z][a-z]+[A-Z]/.test(b.name)) add(b.name[0].toLowerCase() + b.name.slice(1), `/map/${b.slug}`)
  }
  for (const p of places) if (p.name.length >= 5) add(p.name, `/map/${p.slug}`)
  // a name pointing to two different pages is left alone
  for (const [t, n] of seen) if (n > 1) href.delete(t)
  const list = [...href.keys()].sort((a, b) => b.length - a.length).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  terms = { re: new RegExp(`(?<![\\p{L}\\p{N}-])(${list.join('|')})(?![\\p{L}\\p{N}-])`, 'gu'), href }
  return terms
}

type TextPart = string | { text: string; href: string }

// a sentence cut into plain text and links, each name linked once
export function linkify(text: string, skip?: string): TextPart[] {
  const { re, href } = textTerms()
  const out: TextPart[] = []
  const done = new Set<string>(skip ? [skip] : [])
  let last = 0
  for (const m of text.matchAll(re)) {
    const h = href.get(m[1])
    if (!h || done.has(h)) continue
    done.add(h)
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push({ text: m[1], href: h })
    last = m.index + m[1].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}
