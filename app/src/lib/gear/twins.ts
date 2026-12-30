import type { Gear, GearShop } from './types'

// The game ships several copies of a piece (shop, loot, mission) with other uuids but the same name and figures.
// Shown apart they read as doubles in lists, search and the comparator, so they fold into one sheet with the copies'
// slugs as aliases. Twins share kind, piece and name, and no figure known on both differs (one known on one side
// fills the other)

const FIGURES = {
  armor: ['reduction', 'tempMin', 'tempMax', 'radiation', 'capacity'],
  weapon: ['type', 'class', 'magazine', 'rpm', 'range', 'damage', 'pellets', 'dps'],
} as const

type Rec = Record<string, unknown>
const agree = (a: unknown, b: unknown) => a == null || b == null || a === b

function compatible(a: Gear, b: Gear): boolean {
  if (!agree(a.rarity, b.rarity) || !agree(a.weight, b.weight) || !agree(a.variant, b.variant)) return false
  for (const k of FIGURES.armor) if (!agree((a.armor as Rec | null)?.[k], (b.armor as Rec | null)?.[k])) return false
  for (const k of FIGURES.weapon) if (!agree((a.weapon as Rec | null)?.[k], (b.weapon as Rec | null)?.[k])) return false
  return true
}

// keep the sold copy, then one with a picture, then the most complete; source order on a tie
function rank(g: Gear): number {
  const known = [...Object.values(g.armor ?? {}), ...Object.values(g.weapon ?? {})].filter((v) => v != null).length
  return (g.shops.length ? 1000 : 0) + (g.image || g.thumb ? 100 : 0) + known
}

function fillIn<T extends object>(into: T | null, from: T | null): T | null {
  if (!into) return from ? { ...from } : null
  if (!from) return into
  const out = { ...into } as Rec
  for (const [k, v] of Object.entries(from)) if (out[k] == null && v != null) out[k] = v
  return out as T
}

function merge(keep: Gear, other: Gear): Gear {
  const shops = new Map<string, GearShop>()
  for (const s of [...keep.shops, ...other.shops]) {
    const k = `${s.place}|${s.system}`
    const was = shops.get(k)
    if (!was || s.price < was.price) shops.set(k, s)
  }
  const bps = new Map([...keep.blueprintFrom, ...other.blueprintFrom].map((b) => [b.id, b]))
  return {
    ...keep,
    nameFr: keep.nameFr ?? other.nameFr,
    rarity: keep.rarity ?? other.rarity,
    weight: keep.weight ?? other.weight,
    manufacturer: keep.manufacturer ?? other.manufacturer,
    image: keep.image ?? other.image,
    thumb: keep.thumb ?? other.thumb,
    lootable: keep.lootable || other.lootable,
    craftable: keep.craftable || other.craftable,
    event: [...new Set([...keep.event, ...other.event])],
    shops: [...shops.values()].sort((a, b) => a.price - b.price),
    stats: keep.stats.length ? keep.stats : other.stats,
    description: keep.description ?? other.description,
    armor: fillIn(keep.armor, other.armor),
    weapon: fillIn(keep.weapon, other.weapon),
    blueprintFrom: [...bps.values()],
    loot: keep.loot ?? other.loot,
  }
}

// the list without doubles, in source order, and the slug each folded copy now points to
export function foldTwins(all: Gear[]): { list: Gear[]; alias: Map<string, string> } {
  const groups = new Map<string, Gear[][]>()
  for (const g of all) {
    const k = `${g.kind}|${g.piece ?? ''}|${g.name.toLowerCase()}`
    const sets = groups.get(k) ?? []
    const set = sets.find((s) => s.every((x) => compatible(x, g)))
    if (set) set.push(g)
    else sets.push([g])
    groups.set(k, sets)
  }
  const alias = new Map<string, string>()
  const kept = new Map<Gear, Gear>()
  for (const sets of groups.values())
    for (const set of sets) {
      const [head, ...rest] = [...set].sort((a, b) => rank(b) - rank(a))
      let merged = head
      for (const x of rest) {
        merged = merge(merged, x)
        alias.set(x.slug, head.slug)
      }
      kept.set(head, merged)
    }
  return { list: all.filter((g) => kept.has(g)).map((g) => kept.get(g)!), alias }
}
