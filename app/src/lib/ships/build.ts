// a ship's build, browser side: swap data from the ship page and build totals; ready-made builds per theme are in
// build-themes.ts, the share link in build-link.ts. Nothing here reads the snapshots; lib/ships/builder.ts prepares
// the data on the server
import type { CartOffer } from '../cart/types'
import type { PartStats, PartType } from '../play/types'
import type { RigPart, SlotMount } from './ports'

export interface BuildPart {
  slug: string
  name: string
  type: PartType
  size: number
  maker: string | null
  grade: string | null
  class: string | null
  image: string | null
  stats: PartStats
  // power pips drawn, the least that keeps it running and the full draw (absent when unknown or none)
  pw?: [min: number, max: number]
  // shops selling it, cheapest first; empty for loot or reward only
  offers: CartOffer[]
  // its blueprint page, when it can be crafted
  plan?: string
}

export interface BuildSlot {
  type: PartType
  size: number
  // how many of this part the slot holds (a pair of guns, two coolers)
  count: number
  // the part the ship leaves the factory with, null when the catalogue does not know it
  stock: string | null
  // every part of the same type and size, stock included, best first
  options: string[]
  // what holds its parts on the hull (gimbals, turrets, racks), when the game's files say
  mounts?: SlotMount[]
}

export interface BuildData {
  slug: string
  name: string
  image: string | null
  // what decides which recommended builds make sense: size class (1 to 6), hold (SCU), career and role
  ship: {
    size: number | null
    cargo: number | null
    career: string | null
    role: string | null
    power?: { gen: number | null; systems: Record<string, number>; scm: number | null; nav: number | null } | null
    // most pips the guns share, and how many shield generators run at once (absent when no limit)
    pools?: { gun?: number; shield?: number }
    // parts nobody swaps that still draw power or shape flight (flight blade, life support, jump module)
    rig?: RigPart[]
    // from the flight blade, top speeds (m/s) and turn rates (°/s)
    flight?: { scm: number | null; max: number | null; pitch: number | null; yaw: number | null; roll: number | null }
    // both flight modes as the ship leaves the hangar, with top speed (and boost in SCM), seconds to reach it and to
    // stop from it, and the EM signature (SCM with shields up, NAV with the quantum drive ready)
    modes?: {
      scm: { speed: number | null; boost: number | null; to: number | null; stop: number | null; em: number | null }
      nav: { speed: number | null; boost: null; to: number | null; stop: number | null; em: number | null }
    }
  }
  slots: BuildSlot[]
  // hull ports that take a turret the ship leaves the factory without (the Hornet's nose and centre)
  bays?: BuildBay[]
  // parts the game locks on the ship (not swappable, so in no slot), still counted in the totals
  fixed?: { type: PartType; slug: string; count: number; mounts?: SlotMount[] }[]
  parts: Record<string, BuildPart>
  // where the ship itself is sold in game, for a run that buys it too
  shipOffers: CartOffer[]
}

// a hull port a turret may be added to, and the turrets it takes, sold ones first
export interface BuildBay {
  // the game's name of the port, and where it sits: 'nose', 'center', else the port's name
  port: string
  where: string
  size: number
  // what the factory puts there instead (« Stor*All Big Box Model H2 »); '' when the files do not name it, null
  // when the port is empty
  stock: string | null
  turrets: BuildTurret[]
}

export interface BuildTurret {
  uuid: string
  name: string
  size: number
  // the game's sub type (BallTurret, CanardTurret…)
  sub: string
  // shops selling it, cheapest first; empty when none known
  offers: CartOffer[]
  // gun ports, alike ones together, `count` guns of one choice each. `stock` is the gun the factory fits on ships
  // that carry the turret, else the first choice
  guns: { size: number; count: number; stock: string; options: string[] }[]
}

// bay index -> the turret mounted there (its uuid) and its guns that are not the turret's stock ones (gun row -> slug)
export type Bays = Record<number, { t: string; g?: Record<number, string> }>

// the turret mounted in a bay, if it is one the bay takes
export const bayTurret = (d: BuildData, i: number, bays: Bays | undefined): BuildTurret | null => {
  const pick = bays?.[i]
  return (pick && d.bays?.[i]?.turrets.find((x) => x.uuid === pick.t)) || null
}

// one entry per mounted turret gun row, keyed `b<bay>.<row>` for the power grid and the switches
export function bayGuns(d: BuildData, bays: Bays | undefined): { key: string; count: number; part: BuildPart | null; stock: BuildPart | null }[] {
  const out: { key: string; count: number; part: BuildPart | null; stock: BuildPart | null }[] = []
  for (const k of Object.keys(bays ?? {})) {
    const i = Number(k)
    const tu = bayTurret(d, i, bays)
    tu?.guns.forEach((g, j) => {
      const slug = bays![i].g?.[j] ?? g.stock
      out.push({ key: `b${i}.${j}`, count: g.count, part: d.parts[slug] ?? null, stock: null })
    })
  }
  return out
}

// choices held by the bays, a mounted turret plus each changed gun
export const bayChanges = (bays: Bays | undefined) => Object.values(bays ?? {}).reduce((a, b) => a + 1 + Object.keys(b.g ?? {}).length, 0)

// no shop sells it (loot, a reward, an event edition). Still offered since the game accepts it, shown last and dimmed
export const unsold = (p: Pick<BuildPart, 'offers'> | null | undefined): boolean => Boolean(p) && !p!.offers.length

// slot index -> chosen part slug, only where it differs from the stock one. A slot split mount by mount (« Dissocier »
// on the ship page) holds one slug per mount instead, stock ones included, in the order of its mounts
export type Picks = Record<number, string | string[]>

// parts switched off, to see what the ship is worth and draws without them: units off per slot (`s3`), locked
// part (`f0`) or fixed system (`r1`). Not part of the build, so the share link leaves it out
export type Off = Record<string, number>
export const unitsOn = (off: Off | undefined, key: string, count: number) => Math.max(0, (count || 1) - (off?.[key] ?? 0))

export const CLASS_LABEL: Record<string, string> = {
  military: 'Militaire',
  civilian: 'Civil',
  industrial: 'Industriel',
  stealth: 'Furtif',
  competition: 'Compétition',
}

export const partOf = (d: BuildData, slots: BuildSlot[], picks: Picks, i: number): BuildPart | null => {
  const pick = picks[i]
  const slug = (Array.isArray(pick) ? pick[0] : pick) ?? slots[i].stock
  return slug ? (d.parts[slug] ?? null) : null
}

// a slot's parts as totals and the power grid count them, the whole slot or one entry per mount when split
// (`s<slot>.<mount>`, that mount's switch)
export function slotUnits(d: BuildData, picks: Picks, i: number): { key: string; count: number; part: BuildPart | null }[] {
  const pick = picks[i]
  if (Array.isArray(pick)) return pick.map((slug, u) => ({ key: `s${i}.${u}`, count: 1, part: d.parts[slug] ?? null }))
  return [{ key: `s${i}`, count: d.slots[i].count, part: partOf(d, d.slots, picks, i) }]
}

// one slug per mount, null when the slot is not split
export const splitOf = (picks: Picks, i: number): string[] | null => {
  const pick = picks[i]
  return Array.isArray(pick) ? pick : null
}

// a slot's content for comparisons, one slug or its mounts' slugs when they differ (a split slot whose mounts
// all carry the same part is that part)
export const held = (d: BuildData, picks: Picks, i: number): string => {
  const pick = picks[i] ?? d.slots[i].stock ?? ''
  if (!Array.isArray(pick)) return pick
  return pick.every((x) => x === pick[0]) ? pick[0] : pick.join('|')
}

// a slot swapped as a whole counts one, a split slot one per mount that differs
export function pickChanges(d: BuildData | null, picks: Picks): number {
  let n = 0
  for (const [k, pick] of Object.entries(picks)) {
    const stock = d?.slots[Number(k)]?.stock ?? null
    n += Array.isArray(pick) ? pick.filter((x) => x !== stock).length : 1
  }
  return n
}

// ------------------------------------------------------------------ totals --

export type TotalKey =
  'dps' | 'alpha' | 'shieldHp' | 'shieldRegen' | 'power' | 'cooling' | 'qSpeed' | 'qSpool' | 'qFuel' | 'aim' | 'em' | 'ir' | 'health' | 'ordnance'

interface TotalDef {
  key: TotalKey
  label: string
  unit: string
  digits: number
  // smaller is better (signatures, spool time, fuel)
  low?: boolean
  group: string
}

export const TOTALS: TotalDef[] = [
  { key: 'dps', label: 'DPS des canons', unit: '', digits: 0, group: 'Attaque' },
  { key: 'alpha', label: 'Dégâts par salve', unit: '', digits: 0, group: 'Attaque' },
  { key: 'ordnance', label: 'Dégâts des missiles', unit: '', digits: 0, group: 'Attaque' },
  { key: 'shieldHp', label: 'Points de bouclier', unit: '', digits: 0, group: 'Défense' },
  { key: 'shieldRegen', label: 'Régénération', unit: '/s', digits: 0, group: 'Défense' },
  { key: 'health', label: 'Résistance des pièces', unit: 'PV', digits: 0, group: 'Défense' },
  { key: 'power', label: 'Énergie produite', unit: 'seg.', digits: 0, group: 'Systèmes' },
  { key: 'cooling', label: 'Refroidissement', unit: '', digits: 0, group: 'Systèmes' },
  { key: 'aim', label: 'Assistance de visée', unit: 'm', digits: 0, group: 'Systèmes' },
  { key: 'qSpeed', label: 'Vitesse quantique', unit: 'Mm/s', digits: 1, group: 'Voyage' },
  { key: 'qSpool', label: 'Mise en route', unit: 's', digits: 1, low: true, group: 'Voyage' },
  { key: 'qFuel', label: 'Consommation', unit: '/Gm', digits: 4, low: true, group: 'Voyage' },
  { key: 'em', label: 'Signature EM', unit: '', digits: 0, low: true, group: 'Discrétion' },
  { key: 'ir', label: 'Signature IR', unit: '', digits: 0, low: true, group: 'Discrétion' },
]

export const v = (n: number | undefined) => (typeof n === 'number' && Number.isFinite(n) ? n : 0)

// guns and shields add up, the quantum drive and radar count once (the best)
export function totals(d: BuildData, picks: Picks, off?: Off, bays?: Bays): Record<TotalKey, number | null> {
  const t: Record<TotalKey, number> = {
    dps: 0,
    alpha: 0,
    ordnance: 0,
    shieldHp: 0,
    shieldRegen: 0,
    power: 0,
    cooling: 0,
    qSpeed: 0,
    qSpool: 0,
    qFuel: 0,
    aim: 0,
    em: 0,
    ir: 0,
    health: 0,
  }
  const seen = new Set<TotalKey>()
  const take = (s: { type: PartType; count: number }, p: BuildPart | null | undefined, key: string) => {
    if (!p) return
    const st = p.stats
    // a part switched off gives nothing and shows nothing
    const n = unitsOn(off, key, s.count)
    if (!n) return
    const add = (k: TotalKey, x: number | undefined) => {
      if (typeof x !== 'number' || !Number.isFinite(x)) return
      t[k] += x * n
      seen.add(k)
    }
    const one = (k: TotalKey, x: number | undefined, keep: (a: number, b: number) => number) => {
      if (typeof x !== 'number' || !Number.isFinite(x) || x <= 0) return
      t[k] = seen.has(k) ? keep(t[k], x) : x
      seen.add(k)
    }
    if (s.type === 'gun') {
      add('dps', st.dps)
      add('alpha', st.alpha)
    } else if (s.type === 'missile') {
      // a full rack fired; missiles add no signature or durability to the ship
      add('ordnance', st.oDmg)
      return
    } else if (s.type === 'shield') {
      add('shieldHp', st.hp)
      add('shieldRegen', st.regen)
    } else if (s.type === 'power') add('power', st.segments)
    else if (s.type === 'cooler') add('cooling', st.coolant)
    else if (s.type === 'quantum') {
      one('qSpeed', st.qSpeed, Math.max)
      one('qSpool', st.qSpool, Math.min)
      one('qFuel', st.qFuel, Math.min)
    } else if (s.type === 'radar') one('aim', st.aimMax, Math.max)
    add('em', st.em)
    add('ir', st.ir)
    add('health', st.health)
  }
  d.slots.forEach((s, i) => {
    for (const u of slotUnits(d, picks, i)) take({ type: s.type, count: u.count }, u.part, u.key)
  })
  d.fixed?.forEach((f, j) => take(f, d.parts[f.slug], `f${j}`))
  for (const g of bayGuns(d, bays)) take({ type: 'gun', count: g.count }, g.part, g.key)
  return Object.fromEntries((Object.keys(t) as TotalKey[]).map((k) => [k, seen.has(k) ? t[k] : null])) as Record<TotalKey, number | null>
}
