import type { PartType } from '../play/types'
import { bayGuns, slotUnits, unitsOn, type Bays, type BuildData, type BuildPart, type Off, type Picks } from './build'

// in the order of the in-game power screen (labels in French, through t() where shown)
const POWER_SYSTEMS: [key: string, label: string][] = [
  ['WeaponGun', 'Armes'],
  ['Shield', 'Boucliers'],
  ['FlightController', 'Propulseurs'],
  ['WheeledController', 'Roues'],
  ['Cooler', 'Refroidisseurs'],
  ['Radar', 'Radar'],
  ['LifeSupportGenerator', 'Support de vie'],
  ['QuantumDrive', 'Moteur quantique'],
  ['QuantumInterdictionGenerator', 'Brouilleur quantique'],
  ['TractorBeam', 'Rayon tracteur'],
  ['TowingBeam', 'Remorquage'],
  ['WeaponMining', 'Laser de minage'],
  ['SalvageHead', 'Salvage'],
]

// ------------------------------------------------- the power grid of a build --
// the stock ship's figures (ship.power, from the game files) are the base; a swapped part moves its column by the
// difference of the two draws, a part switched off takes its draw away

export type FlightMode = 'scm' | 'nav'

// a power plant makes power, a missile draws none
const SYSTEM: Partial<Record<PartType, string>> = { gun: 'WeaponGun', shield: 'Shield', cooler: 'Cooler', radar: 'Radar', quantum: 'QuantumDrive' }
const RIG_SYSTEM: Record<string, string | undefined> = { flight: 'FlightController', life: 'LifeSupportGenerator' }

// identical parts on one system; `key` is its switch (see Off), `on` how many still run
interface PowerUnit {
  key: string
  sys: string
  count: number
  on: number
  // full and least draw of one now, and full draw of one as the ship leaves the factory (null when unknown)
  max: number | null
  min: number | null
  stock: number | null
  // gun of a turret the player added, absent from the stock ship
  added?: boolean
}

/** @public used by the data repo (la-citadelle-donnees) */
export function powerUnits(d: BuildData, picks: Picks, off?: Off, bays?: Bays): PowerUnit[] {
  const out: PowerUnit[] = []
  const add = (key: string, sys: string | undefined, count: number, now: BuildPart['pw'], stock: BuildPart['pw'], added?: boolean) => {
    if (!sys) return
    const n = count || 1
    out.push({
      key,
      sys,
      count: n,
      on: unitsOn(off, key, n),
      max: now?.[1] ?? null,
      min: now?.[0] ?? null,
      stock: stock?.[1] ?? null,
      ...(added ? { added } : {}),
    })
  }
  d.slots.forEach((s, i) => {
    for (const u of slotUnits(d, picks, i)) add(u.key, SYSTEM[s.type], u.count, u.part?.pw, s.stock ? d.parts[s.stock]?.pw : undefined)
  })
  d.fixed?.forEach((f, j) => add(`f${j}`, SYSTEM[f.type], f.count, d.parts[f.slug]?.pw, d.parts[f.slug]?.pw))
  d.ship.rig?.forEach((r, j) => add(`r${j}`, r.pw ? RIG_SYSTEM[r.kind] : undefined, r.n, r.pw, r.pw))
  for (const g of bayGuns(d, bays)) add(g.key, SYSTEM.gun, g.count, g.part?.pw, undefined, true)
  return out
}

export interface PowerColumn {
  key: string
  // French label, or the game's own group name when the site has none
  label: string
  // pips the system can take now, and the least that keeps what is on running
  cap: number
  min: number
  // mode: the flight mode cuts it (shields in NAV, quantum drive in SCM); off: all its parts are off
  state: 'on' | 'mode' | 'off'
  // switches of its parts; empty when the ship gives the system's draw but not which part
  units: string[]
}

const round = (x: number) => Math.round(x * 10) / 10

// guns share a pool, and only so many shields run at once
function need(sys: string, draws: number[], pools: BuildData['ship']['pools']): number {
  const sum = (l: number[]) => l.reduce((a, x) => a + x, 0)
  if (sys === 'WeaponGun' && pools?.gun) return Math.min(pools.gun, sum(draws))
  if (sys === 'Shield' && pools?.shield) return sum([...draws].sort((a, b) => b - a).slice(0, pools.shield))
  return sum(draws)
}

export function powerGrid(d: BuildData, picks: Picks, off: Off | undefined, mode: FlightMode, bays?: Bays): { gen: number; columns: PowerColumn[] } | null {
  const pw = d.ship.power
  if (!pw || !pw.gen || !Object.keys(pw.systems).length) return null

  // stock output, moved by what the chosen plants make more or less, less those switched off
  let made = 0
  let stockMade = 0
  const plant = (type: PartType, key: string, count: number, now: BuildPart | null | undefined, stock: BuildPart | null | undefined) => {
    if (type !== 'power') return
    made += (now?.stats.segments ?? 0) * unitsOn(off, key, count)
    stockMade += (stock?.stats.segments ?? 0) * (count || 1)
  }
  d.slots.forEach((s, i) => {
    for (const u of slotUnits(d, picks, i)) plant(s.type, u.key, u.count, u.part, s.stock ? d.parts[s.stock] : null)
  })
  d.fixed?.forEach((f, j) => plant(f.type, `f${j}`, f.count, d.parts[f.slug], d.parts[f.slug]))
  const gen = Math.max(0, round(pw.gen + made - stockMade))

  const units = powerUnits(d, picks, off, bays)
  const keys = [...POWER_SYSTEMS.map(([k]) => k), ...Object.keys(pw.systems).filter((k) => !POWER_SYSTEMS.some(([x]) => x === k))]
  const columns: PowerColumn[] = []
  for (const key of keys) {
    const mine = units.filter((u) => u.sys === key)
    const base = pw.systems[key]
    if (base == null && !mine.some((u) => u.stock || u.max)) continue
    // a part whose draw the files do not give takes an even share of what the ship says the system draws; the guns
    // of an added turret were not in the stock ship's figures
    const factory = mine.filter((u) => !u.added)
    const even = base != null && factory.length ? base / factory.reduce((a, u) => a + u.count, 0) : 0
    const each = (u: PowerUnit, x: number | null, n: number) => Array.from({ length: n }, () => x ?? even)
    const stock = need(
      key,
      factory.flatMap((u) => each(u, u.stock, u.count)),
      d.ship.pools,
    )
    const now = need(
      key,
      mine.flatMap((u) => each(u, u.max, u.on)),
      d.ship.pools,
    )
    const running = mine.some((u) => u.on > 0)
    const cap = !mine.length ? (base ?? 0) : !running ? 0 : Math.max(0, round((base ?? stock) + now - stock))
    const least = need(
      key,
      mine.flatMap((u) => each(u, u.min ?? u.max, u.on)),
      d.ship.pools,
    )
    const cut = (mode === 'nav' && key === 'Shield') || (mode === 'scm' && key === 'QuantumDrive')
    columns.push({
      key,
      label: POWER_SYSTEMS.find(([k]) => k === key)?.[1] ?? key,
      cap,
      min: Math.min(cap, round(least)),
      state: mine.length && !running ? 'off' : cut ? 'mode' : 'on',
      units: mine.map((u) => u.key),
    })
  }
  return { gen, columns }
}

// every running system gets the same share of what it can take, in whole pips as the game hands them out; the pips
// left go one by one to the systems furthest from their share
export function splitPower(gen: number, caps: number[]): number[] {
  const total = caps.reduce((a, c) => a + c, 0)
  if (!total) return caps.map(() => 0)
  const share = Math.min(1, gen / total)
  const out = caps.map((c) => Math.min(c, Math.floor(c * share + 1e-9)))
  let left = round(Math.min(gen, total) - out.reduce((a, x) => a + x, 0))
  while (left > 1e-9) {
    let best = -1
    let gap = 1e-9
    caps.forEach((c, i) => {
      const g = c * share - out[i] + (c - out[i] > 0 ? 1e-6 : 0)
      if (c - out[i] > 1e-9 && g > gap) {
        best = i
        gap = g
      }
    })
    if (best < 0) break
    const add = Math.min(1, caps[best] - out[best], left)
    out[best] = round(out[best] + add)
    left = round(left - add)
  }
  return out
}
