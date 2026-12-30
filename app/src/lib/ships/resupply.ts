// a full restock from a carrier's service bay (Ship Hangar Services), drawn from the supplies in its hold. Quantities
// are the game files'; prices come from terminal scans. Repair draws RMC, but no source says how much per hull point
import type { Ship } from './types'

// each a commodity of the trade pages
export type SupplyKind = 'hydrogen' | 'quantum' | 'ammo' | 'decoy' | 'noise' | 'rmc'

interface PriceSpot {
  place: string
  system?: string | null
  price: number
}

// how the price was worked out, for the card that explains it
export interface SupplyPrice {
  // commodity (trade page) or missile (component page)
  slug: string
  href: string
  // median for commodities sold at many terminals, min (the cheapest shop) for missiles
  basis: 'median' | 'min'
  // aUEC per SCU or per missile
  value: number
  median: number
  mean: number
  min: number
  max: number
  minAt: string | null
  minSystem: string | null
  places: number
  // every price asked and how many places ask it, cheapest first
  groups: { price: number; count: number }[]
}

export interface PriceBook {
  hydrogen: SupplyPrice | null
  quantum: SupplyPrice | null
  decoy: SupplyPrice | null
  noise: SupplyPrice | null
  rmc: SupplyPrice | null
  // by gun size
  ammo: Record<number, SupplyPrice>
}

export interface SupplyLine {
  kind: Exclude<SupplyKind, 'rmc'> | 'missile'
  // gun size for ammunition, missile size for missiles
  size: number | null
  // SCU drawn from the hold; none for missiles, loaded one by one
  scu: number | null
  // rounds, decoys, noise charges or missiles
  units: number | null
  name: string | null
  // unit is per SCU or per missile, cost the line's total in aUEC; null when nothing sells it
  price: SupplyPrice | null
  unit: number | null
  cost: number | null
}

export interface Resupply {
  refuel: SupplyLine[]
  rearm: SupplyLine[]
  // partial when some lines have no price
  total: number
  partial: boolean
}

const SCU = 1_000_000

export function supplyPrice(slug: string, spots: PriceSpot[], o: { basis?: SupplyPrice['basis']; href?: string } = {}): SupplyPrice | null {
  const list = spots.filter((p) => p.price > 0).sort((a, b) => a.price - b.price)
  if (!list.length) return null
  const prices = list.map((p) => p.price)
  const median = prices[Math.floor(prices.length / 2)]
  const groups: SupplyPrice['groups'] = []
  for (const price of prices) {
    const last = groups[groups.length - 1]
    if (last?.price === price) last.count += 1
    else groups.push({ price, count: 1 })
  }
  const basis = o.basis ?? 'median'
  return {
    slug,
    href: o.href ?? `/trade/${slug}`,
    basis,
    value: basis === 'min' ? prices[0] : median,
    median,
    mean: Math.round(prices.reduce((a, x) => a + x, 0) / prices.length),
    min: prices[0],
    max: prices[prices.length - 1],
    minAt: list[0].place,
    minSystem: list[0].system ?? null,
    places: list.length,
    groups,
  }
}

const line = (kind: SupplyLine['kind'], scu: number, units: number | null, price: SupplyPrice | null, size: number | null = null): SupplyLine => ({
  kind,
  size,
  scu,
  units,
  name: null,
  price,
  unit: price?.value ?? null,
  cost: price ? Math.round(scu * price.value) : null,
})

// a full restock from empty with the stock loadout; `missile` prices one missile by game id (null when not sold)
export function resupply(
  s: Pick<Ship, 'fuel' | 'quantum' | 'decoys' | 'noise' | 'missiles' | 'resupply'>,
  book: PriceBook,
  missile: (uuid: string | null) => SupplyPrice | null,
): Resupply | null {
  const refuel: SupplyLine[] = []
  if (s.fuel) refuel.push(line('hydrogen', s.fuel, null, book.hydrogen))
  if (s.quantum?.fuel) refuel.push(line('quantum', s.quantum.fuel, null, book.quantum))

  const rearm: SupplyLine[] = []
  for (const a of s.resupply?.ammo ?? []) rearm.push(line('ammo', a.uscu / SCU, a.rounds, book.ammo[a.size] ?? null, a.size))
  if (s.resupply?.decoy) rearm.push(line('decoy', s.resupply.decoy / SCU, s.decoys ?? null, book.decoy))
  if (s.resupply?.noise) rearm.push(line('noise', s.resupply.noise / SCU, s.noise ?? null, book.noise))
  for (const m of s.missiles) {
    const price = missile(m.uuid ?? null)
    rearm.push({
      kind: 'missile',
      size: m.size,
      scu: null,
      units: m.count,
      name: m.name,
      price,
      unit: price?.value ?? null,
      cost: price ? price.value * m.count : null,
    })
  }

  const all = [...refuel, ...rearm]
  if (!all.length) return null
  return { refuel, rearm, total: all.reduce((sum, l) => sum + (l.cost ?? 0), 0), partial: all.some((l) => l.cost == null) }
}
