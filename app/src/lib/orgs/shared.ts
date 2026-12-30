// members' ships and blueprints, read from their account's copy of their data (src/lib/account/sync.ts) for those
// who chose to share. Server only
import { cleanFleet } from '../fleet/model'
import { crafting, mining, ships, trade } from '../data'
import { shipUrlSlug } from '../ships/url'
import { gameName } from '../game-name'
import { msg } from '@/i18n/runtime'
import type { GameLink } from './model'

const FLEET_KEY = 'citadelle.fleet.v1'
const BLUEPRINTS_KEY = 'citadelle.blueprints.v1'

function entry(doc: unknown, key: string): unknown {
  const local = doc && typeof doc === 'object' ? (doc as { local?: Record<string, { value?: unknown }> }).local : null
  const raw = local?.[key]?.value
  if (typeof raw !== 'string') return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export const fleetOf = (doc: unknown) => cleanFleet(entry(doc, FLEET_KEY)).ships
export function blueprintsOf(doc: unknown): string[] {
  const v = entry(doc, BLUEPRINTS_KEY) as { owned?: unknown } | null
  return Array.isArray(v?.owned) ? [...new Set(v.owned.filter((s): s is string => typeof s === 'string' && s.length < 120))] : []
}

interface SharedShip {
  slug: string
  href: string
  name: string
  maker: string | null
  career: string | null
  role: string | null
  size: number | null
  image: string | null
  concept: boolean
  // the members who have it, one name per copy
  owners: { name: string; count: number }[]
  count: number
}
interface SharedBlueprint {
  slug: string
  href: string
  name: string
  kind: string
  maker: string | null
  image: string | null
  owners: string[]
}
interface SharedMember {
  userId: string
  name: string
  ships: number
  blueprints: number
  synced: boolean
}

export function pool(rows: { userId: string; name: string; shareFleet: boolean; shareBlueprints: boolean; doc: unknown }[]) {
  const catalogue = new Map(ships().map((s) => [s.slug, s]))
  const plans = new Map(crafting().blueprints.map((b) => [b.slug, b]))
  const shipsBy = new Map<string, SharedShip>()
  const bpBy = new Map<string, SharedBlueprint>()
  const people: SharedMember[] = []
  for (const r of rows) {
    const fleet = r.shareFleet ? fleetOf(r.doc) : []
    const owned = r.shareBlueprints ? blueprintsOf(r.doc) : []
    people.push({ userId: r.userId, name: r.name, ships: fleet.length, blueprints: owned.length, synced: r.doc != null })
    const mine = new Map<string, number>()
    for (const s of fleet) mine.set(s.slug, (mine.get(s.slug) ?? 0) + 1)
    for (const [slug, n] of mine) {
      const c = catalogue.get(slug)
      if (!c) continue
      const cur =
        shipsBy.get(slug) ??
        ({
          slug,
          href: `/ships/${shipUrlSlug(slug)}`,
          name: c.name,
          maker: c.manufacturer,
          career: c.career,
          role: c.role,
          size: c.size,
          image: c.images[0] ?? null,
          concept: Boolean(c.concept),
          owners: [],
          count: 0,
        } satisfies SharedShip)
      cur.owners.push({ name: r.name, count: n })
      cur.count += n
      shipsBy.set(slug, cur)
    }
    for (const slug of owned) {
      const b = plans.get(slug)
      if (!b) continue
      const cur = bpBy.get(slug) ?? {
        slug,
        href: `/crafting/${slug}`,
        name: gameName(b.name, b.nameFr),
        kind: b.kind,
        maker: b.manufacturer,
        image: b.image,
        owners: [],
      }
      cur.owners.push(r.name)
      bpBy.set(slug, cur)
    }
  }
  return {
    ships: [...shipsBy.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    blueprints: [...bpBy.values()].sort((a, b) => b.owners.length - a.owners.length || a.name.localeCompare(b.name)),
    members: people,
  }
}

// ------------------------------------------------------------------ help for a request --
// where to find what the org asks for, from the site's data, and which members are best placed to help
interface Help {
  // « where to find it » lines, each a label and a site page
  where: { label: string; detail: string | null; href: string | null }[]
  // site tools that fit
  tools: { label: string; href: string }[]
  // members who can help (they own the blueprint, a ship made for the job…)
  helpers: { name: string; why: string }[]
  // blueprint costs, for a request of things to craft
  costs: { material: string; quantity: number; unit: string; href: string | null }[]
}

const MINING_ROLES = /mining|miner|minage/i
const CARGO_CAREERS = new Set(['Transporter', 'Transport', 'Industrial'])

export function helpFor(item: GameLink | null, shared: ReturnType<typeof pool>): Help {
  const out: Help = { where: [], tools: [], helpers: [], costs: [] }
  if (!item) return out
  const slug = item.h.split(/[?#]/)[0].split('/').pop() ?? ''
  if (item.k === 'ore') {
    const ore = mining().ores.find((o) => o.slug === slug)
    if (ore) {
      for (const s of ore.spots
        .slice()
        .sort((a, b) => b.chance * b.maxPct - a.chance * a.maxPct)
        .slice(0, 4))
        out.where.push({ label: s.location, detail: `${s.system} · ${Math.round(s.chance * 100)} %`, href: `/minerals/${ore.slug}` })
      const ref = ore.refineries.slice().sort((a, b) => b.bonus - a.bonus)[0]
      if (ref) out.where.push({ label: ref.name, detail: `${ref.system} · ${ref.bonus > 0 ? '+' : ''}${ref.bonus} %`, href: '/mining/calculator' })
    }
    out.tools.push({ label: msg('Calculateur de minage'), href: '/mining/calculator' }, { label: msg('Matériel de minage'), href: '/mining/gear' })
    for (const s of shared.ships.filter((x) => MINING_ROLES.test(`${x.role ?? ''} ${x.name}`)).slice(0, 4))
      for (const o of s.owners) out.helpers.push({ name: o.name, why: s.name })
  } else if (item.k === 'commodity') {
    const c = trade().commodities.find((x) => x.slug === slug)
    if (c)
      for (const b of c.buy
        .slice()
        .sort((a, z) => a.price - z.price)
        .slice(0, 4))
        out.where.push({ label: b.terminal, detail: `${b.system} · ${Math.round(b.price)} aUEC`, href: `/trade/${c.slug}` })
    out.tools.push({ label: msg('Routes commerciales'), href: '/routes' }, { label: msg('Marchandises'), href: '/trade' })
    for (const s of shared.ships.filter((x) => x.career && CARGO_CAREERS.has(x.career)).slice(0, 4))
      for (const o of s.owners) out.helpers.push({ name: o.name, why: s.name })
  } else if (item.k === 'blueprint') {
    const b = crafting().blueprints.find((x) => x.slug === slug)
    const mats = crafting().materials
    if (b)
      for (const cost of b.costs) {
        const m = mats.find((x) => x.slug === cost.material)
        out.costs.push({
          material: m ? gameName(m.name, m.nameFr) : cost.material,
          quantity: cost.quantity,
          unit: cost.unit,
          href: m ? (m.oreSlug ? `/minerals/${m.oreSlug}` : m.commoditySlug ? `/trade/${m.commoditySlug}` : null) : null,
        })
      }
    out.tools.push({ label: msg('Fabrication'), href: '/crafting' })
    const have = shared.blueprints.find((x) => x.slug === slug)
    for (const n of have?.owners ?? []) out.helpers.push({ name: n, why: msg('a le plan') })
  } else if (item.k === 'material') {
    const m = crafting().materials.find((x) => x.slug === slug || x.oreSlug === slug || x.commoditySlug === slug)
    if (m) for (const sp of m.spots.slice(0, 4)) out.where.push({ label: sp.location, detail: `${sp.system} · ${Math.round(sp.chance * 100)} %`, href: item.h })
    if (m?.buy) out.where.push({ label: m.buy.place, detail: `${m.buy.system} · ${Math.round(m.buy.price)} aUEC`, href: item.h })
    out.tools.push({ label: msg('Fabrication'), href: '/crafting' })
  } else {
    out.where.push({ label: item.t, detail: null, href: item.h })
    const plan = crafting().blueprints.find((b) => b.gearSlug && item.h.endsWith(`/${b.gearSlug}`))
    if (plan) {
      out.tools.push({ label: msg('Fabrication'), href: `/crafting/${plan.slug}` })
      for (const n of shared.blueprints.find((x) => x.slug === plan.slug)?.owners ?? []) out.helpers.push({ name: n, why: msg('a le plan') })
    }
  }
  // one line per member
  const seen = new Set<string>()
  out.helpers = out.helpers.filter((h) => !seen.has(h.name) && seen.add(h.name)).slice(0, 6)
  return out
}
