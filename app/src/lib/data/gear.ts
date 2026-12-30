import type { Gear } from '../gear/types'
import type { Contract } from '../wikelo/types'
import { foldTwins } from '../gear/twins'
import { cache, fill, snapshot } from './snapshot'
import { wikelo } from './wikelo'

// copies folded into another sheet (lib/gear/twins.ts) keep their old address
let gearAlias = new Map<string, string>()
export function gearSlugOf(slug: string): string {
  gear()
  return gearAlias.get(slug) ?? slug
}

export function gear(): Gear[] {
  return snapshot<Gear[]>('gear.json', [], (raw) => {
    const folded = foldTwins(raw)
    gearAlias = folded.alias
    const all = folded.list
    // a model with no picture takes its fill picture, else a family member's (same helmet or rifle, another colour)
    const family = new Map<string, Gear>()
    for (const g of all)
      if ((g.thumb || g.image) && g.family && !family.has(`${g.kind}|${g.piece}|${g.family}`)) family.set(`${g.kind}|${g.piece}|${g.family}`, g)
    for (const g of all)
      if (!g.thumb && !g.image) {
        const twin = family.get(`${g.kind}|${g.piece}|${g.family}`)
        const pic = fill('gear', g.slug) ?? twin?.thumb ?? twin?.image ?? null
        if (pic) {
          g.thumb = pic
          g.image = g.image ?? pic
        }
      }
    return all
  })
}

export function gearItem(slug: string): Gear | undefined {
  const all = gear()
  return all.find((g) => g.slug === slug) ?? all.find((g) => g.slug === gearSlugOf(slug))
}

const gearKey = (n: string) =>
  n
    .toLowerCase()
    .replace(/\barmor\s+/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

export function gearWikelo(g: Gear): { asks: Contract[]; gives: Contract[] } {
  const k = gearKey(g.name)
  const all = wikelo().contracts
  return {
    asks: all.filter((c) => c.orders.some((o) => gearKey(o.name) === k)),
    gives: all.filter((c) => c.rewards.some((r) => gearKey(r.name) === k)),
  }
}

let wikeloNames: Set<string> | null = null
export function inWikelo(g: Gear): boolean {
  if (!wikeloNames) {
    wikeloNames = new Set(wikelo().contracts.flatMap((c) => [...c.orders, ...c.rewards].map((x) => gearKey(x.name))))
  }
  return wikeloNames.has(gearKey(g.name))
}

// "Antium Armor Arms" -> Antium Arms
export function gearByName(name: string): Gear | undefined {
  const k = gearKey(name)
  return gear().find((g) => gearKey(g.name) === k)
}

export interface GearSet {
  slug: string
  family: string
  kind: Gear['kind']
  items: Gear[]
  // best rarity of the set, for sorting and colour
  rarity: string | null
  rarities: string[]
  weight: string | null
  manufacturer: string | null
  image: string | null
  variants: (string | null)[]
  pieces: string[]
  loot: string | null
}

const RARITY_RANK = ['Legendary', 'Epic', 'Rare', 'Uncommon', 'Common']
const PIECE_ORDER = ['helmet', 'core', 'arms', 'legs', 'backpack', 'undersuit']

export function gearSets(kind: Gear['kind']): GearSet[] {
  const key = `sets-${kind}`
  if (cache.has(key)) return cache.get(key) as GearSet[]
  const by = new Map<string, Gear[]>()
  for (const g of gear()) {
    if (g.kind !== kind) continue
    by.set(g.family, [...(by.get(g.family) ?? []), g])
  }
  const sets = [...by.entries()].map(([family, items]) => {
    const rarities = [...new Set(items.map((i) => i.rarity).filter((r): r is string => Boolean(r)))].sort(
      (a, b) => RARITY_RANK.indexOf(a) - RARITY_RANK.indexOf(b),
    )
    // base core first, then any core, then anything with a picture
    const cover =
      items.find((i) => i.piece === 'core' && !i.variant && i.image) ??
      items.find((i) => i.piece === 'core' && i.image) ??
      items.find((i) => !i.variant && i.image) ??
      items.find((i) => i.image)
    const weights = items.map((i) => i.weight).filter((w): w is string => Boolean(w) && w !== 'Helmet' && w !== 'Personal')
    return {
      slug: slugifyName(`${kind === 'weapon' ? 'arme' : 'set'}-${family}`),
      family,
      kind,
      items,
      rarity: rarities[0] ?? null,
      rarities,
      weight: weights.sort((a, b) => weights.filter((x) => x === b).length - weights.filter((x) => x === a).length)[0] ?? null,
      manufacturer: items.find((i) => i.manufacturer)?.manufacturer ?? null,
      image: cover?.thumb ?? null,
      variants: [...new Set(items.map((i) => i.variant))],
      pieces: PIECE_ORDER.filter((p) => items.some((i) => i.piece === p)),
      loot: items.find((i) => i.loot)?.loot ?? null,
    }
  })
  cache.set(key, sets)
  return sets
}

export function gearSet(slug: string): GearSet | undefined {
  return [...gearSets('armor'), ...gearSets('weapon')].find((s) => s.slug === slug)
}

export function setOf(g: Gear): GearSet | undefined {
  return gearSets(g.kind).find((s) => s.family === g.family)
}

function slugifyName(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
