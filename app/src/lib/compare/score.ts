// scores per use and gains or losses against the best; pure, run in the browser as the player changes the weights
import type { CompareItem, CompareProfile, CompareRef, CompareStat } from './types'
import { t } from '@/i18n/runtime'

export const PART_LABEL: Record<string, string> = {
  shield: 'Boucliers',
  power: 'Générateurs',
  cooler: 'Refroidisseurs',
  quantum: 'Moteurs quantiques',
  radar: 'Radars',
  gun: 'Canons',
  missile: 'Missiles',
}
export const partRef = (p: { slug: string; name: string; image: string | null }, type: string): CompareRef => ({
  key: `part:${p.slug}`,
  kind: 'part',
  family: type,
  familyLabel: t(PART_LABEL[type] ?? type),
  name: p.name,
  image: p.image,
})
// must match lib/compare/gear-items.ts
export const miningHeadRef = (p: { slug: string; name: string; image: string | null }): CompareRef => ({
  key: `mining:${p.slug}`,
  kind: 'mining',
  family: 'laser',
  familyLabel: t('Têtes de minage'),
  name: p.name,
  image: p.image,
})

// weights name stat ids; ids an item lacks are ignored
const SHIP: CompareProfile[] = [
  { id: 'all', label: 'Polyvalent', weights: { dps: 1, shieldHp: 1, hull: 1, scm: 1, cargo: 1, qSpeed: 1, price: 1 } },
  { id: 'combat', label: 'Combat', weights: { dps: 3, alpha: 1, shieldHp: 2, shieldRegen: 1, hull: 1.5, armorHp: 1, scm: 1, pitch: 1.5, price: 0.5 } },
  { id: 'cargo', label: 'Transport', weights: { cargo: 3, shieldHp: 1, hull: 1, scm: 1, qSpeed: 1.5, qRange: 1, price: 1 } },
  { id: 'explore', label: 'Exploration', weights: { qSpeed: 2, qRange: 2, fuel: 1, scm: 1, max: 1, cargo: 0.5, beds: 1, em: 0.5 } },
  { id: 'mining', label: 'Minage', weights: { ore: 3, cargo: 1, shieldHp: 1, hull: 1, price: 1 } },
  {
    id: 'salvage',
    label: 'Salvage',
    weights: { salvRate: 4, salvKept: 1.5, salvHeads: 1, salvSlots: 0.5, cargo: 1.5, tractorPull: 0.5, shieldHp: 0.5, hull: 0.5, price: 1 },
  },
  { id: 'stealth', label: 'Discrétion', weights: { em: 2, ir: 2, cs: 2, scm: 1, dps: 0.5 } },
  { id: 'budget', label: 'Petit budget', weights: { price: 3, claim: 1, dps: 1, cargo: 1, shieldHp: 1 } },
]
const ARMOR: CompareProfile[] = [
  { id: 'all', label: 'Protection', weights: { reduction: 3, tempMax: 1, tempMin: 1, radiation: 1, capacity: 1, price: 0.5 } },
  { id: 'carry', label: 'Stockage', weights: { capacity: 3, reduction: 1, price: 0.5 } },
  { id: 'budget', label: 'Petit budget', weights: { price: 3, reduction: 1, capacity: 1 } },
]
const WEAPON: CompareProfile[] = [
  { id: 'all', label: 'Polyvalent', weights: { dps: 2, damage: 1.5, range: 1.5, magazine: 1, rpm: 0.5, price: 0.5 } },
  { id: 'burst', label: 'Gros dégâts', weights: { damage: 3, dps: 1.5, range: 1 } },
  { id: 'range', label: 'Longue portée', weights: { range: 3, damage: 1.5, dps: 1 } },
  { id: 'budget', label: 'Petit budget', weights: { price: 3, dps: 1, magazine: 1 } },
]
const PART: Record<string, CompareProfile[]> = {
  shield: [
    { id: 'all', label: 'Tenue', weights: { hp: 3, regen: 2, health: 0.5, powerDraw: 0.5, price: 0.5 } },
    { id: 'stealth', label: 'Discrétion', weights: { em: 3, hp: 1, regen: 1 } },
  ],
  power: [
    { id: 'all', label: 'Énergie', weights: { segments: 3, health: 0.5, em: 0.5, price: 0.5 } },
    { id: 'stealth', label: 'Discrétion', weights: { em: 3, segments: 1 } },
  ],
  cooler: [
    { id: 'all', label: 'Refroidissement', weights: { coolant: 3, health: 0.5, ir: 0.5, price: 0.5 } },
    { id: 'stealth', label: 'Discrétion', weights: { ir: 3, em: 1, coolant: 1 } },
  ],
  quantum: [
    { id: 'all', label: 'Voyage', weights: { qSpeed: 3, qSpool: 1, qFuel: 1.5, price: 0.5 } },
    { id: 'eco', label: 'Économe', weights: { qFuel: 3, qSpeed: 1 } },
  ],
  gun: [
    { id: 'all', label: 'Puissance', weights: { dps: 3, alpha: 1, range: 1, price: 0.5 } },
    { id: 'alpha', label: 'Gros coups', weights: { alpha: 3, dps: 1, range: 1 } },
  ],
  missile: [
    { id: 'all', label: 'Puissance', weights: { oDmg: 3, oLockRange: 1, oSpeed: 1, oLock: 1, price: 0.5 } },
    { id: 'quick', label: 'Verrouillage rapide', weights: { oLock: 3, oSpeed: 2, oDmg: 1 } },
  ],
}
const MINING: Record<string, CompareProfile[]> = {
  laser: [
    {
      id: 'all',
      label: 'Polyvalent',
      weights: { powerMax: 2, extractPower: 1.5, resistance: 1, instability: 1, optimalWindow: 1, optimalRange: 1, moduleSlots: 1, price: 0.5 },
    },
    { id: 'hard', label: 'Roches dures', weights: { powerMax: 3, resistance: 2, instability: 1 } },
    { id: 'gentle', label: 'Roches instables', weights: { instability: 3, optimalWindow: 2, shatter: 1, powerMin: 1 } },
  ],
  module: [{ id: 'all', label: 'Polyvalent', weights: { power: 2, resistance: 1, instability: 1, optimalWindow: 1, extractPower: 1, price: 0.5 } }],
  gadget: [{ id: 'all', label: 'Polyvalent', weights: { resistance: 1.5, instability: 1.5, optimalWindow: 1, shatter: 1, price: 0.5 } }],
  pod: [{ id: 'all', label: 'Contenance', weights: { capacity: 3, health: 1, price: 0.5 } }],
}
const GENERIC: CompareProfile[] = [{ id: 'all', label: 'Tout pareil', weights: {} }]

function profiles(kind: string, family: string): CompareProfile[] {
  if (kind === 'ship') return SHIP
  if (kind === 'gear') return family === 'weapon' ? WEAPON : ARMOR
  if (kind === 'part') return PART[family] ?? GENERIC
  if (kind === 'mining') return MINING[family] ?? GENERIC
  return GENERIC
}

export function profilesFor(kind: string, family: string): CompareProfile[] {
  return profiles(kind, family).map((p) => ({ ...p, label: t(p.label) }))
}

// salvage ships open on « Salvage », miners on « Minage »
export function autoProfile(items: CompareItem[], list: CompareProfile[]): CompareProfile {
  const all = (id: string) => items.length > 0 && items.every((it) => statMap(it).get(id)?.v != null)
  const want = items[0]?.kind !== 'ship' ? null : all('salvRate') ? 'salvage' : all('ore') ? 'mining' : null
  return list.find((p) => p.id === want) ?? list[0]
}

export function statMap(it: CompareItem): Map<string, CompareStat> {
  return new Map(it.groups.flatMap((g) => g.stats.map((s) => [s.id, s] as const)))
}

// 0..100, the weighted mean of each stat's standing in its family; empty weights weigh every rated stat alike.
// A weighted stat the item lacks but a peer has counts as the worst (a fighter has no salvage rate)
export function score(it: CompareItem, weights: Record<string, number>, peers: CompareItem[] = []): number | null {
  let sum = 0
  let total = 0
  const all = !Object.keys(weights).length
  const own = statMap(it)
  for (const s of own.values()) {
    if (s.pct == null) continue
    const w = all ? 1 : (weights[s.id] ?? 0)
    if (!(w > 0)) continue
    sum += w * s.pct
    total += w
  }
  if (!all) {
    const rated = new Set(peers.flatMap((p) => [...statMap(p).values()].filter((s) => s.pct != null).map((s) => s.id)))
    for (const id of rated) {
      const w = weights[id] ?? 0
      if (w > 0 && own.get(id)?.v == null) total += w
    }
  }
  return total > 0 ? Math.round((sum / total) * 100) : null
}

interface Edge {
  id: string
  label: string
  // gap on the real values, in percent of the best item's value
  pct: number | null
  // gap on the standing, -1..1
  gap: number
}

// weighted stats first, then biggest gaps first
export function edges(it: CompareItem, ref: CompareItem, weights: Record<string, number>, max = 3) {
  const a = statMap(it)
  const out: Edge[] = []
  for (const s of statMap(ref).values()) {
    const o = a.get(s.id)
    if (!o || o.pct == null || s.pct == null || o.v == null || s.v == null || !o.better) continue
    const gap = o.pct - s.pct
    if (Math.abs(gap) < 0.04) continue
    const pct = s.v !== 0 ? ((o.v - s.v) / Math.abs(s.v)) * 100 : null
    out.push({ id: s.id, label: s.label, pct, gap: gap * (1 + (weights[s.id] ?? 0)) })
  }
  const sorted = out.sort((x, y) => Math.abs(y.gap) - Math.abs(x.gap))
  return { better: sorted.filter((e) => e.gap > 0).slice(0, max), worse: sorted.filter((e) => e.gap < 0).slice(0, max) }
}

// null when the stat has no direction or all values are equal
export function bestOf(values: (number | null)[], better?: 'high' | 'low'): number | null {
  const v = values.filter((x): x is number => x != null)
  if (!v.length || !better || new Set(v).size < 2) return null
  return better === 'high' ? Math.max(...v) : Math.min(...v)
}
