export const CRATE_SIZES = [1, 2, 4, 8, 16, 24, 32] as const
export type CrateSize = (typeof CRATE_SIZES)[number]

// [width, height, length] in SCU cubes (1.25 m); from 8 SCU up crates are two cubes high
export const CRATE: Record<CrateSize, [number, number, number]> = {
  1: [1, 1, 1],
  2: [1, 1, 2],
  4: [2, 1, 2],
  8: [2, 2, 2],
  16: [2, 2, 4],
  24: [2, 2, 6],
  32: [2, 2, 8],
}

export interface ShipCargo {
  sizes: CrateSize[]
  // max crates of each size, one size at a time; null when the grids are unknown
  counts: Partial<Record<CrateSize, number>> | null
  source: 'uex' | 'grid' | 'both'
}

export interface CargoFile {
  ships: Record<string, ShipCargo>
}

// [width, height, length] in SCU cubes, plus the biggest crate allowed (max_scu_box)
type Grid = [number, number, number, number?]

// crates lie flat, turned on the floor if that fits more
export function crateCounts(grids: Grid[], allowed: number[] | null): Partial<Record<CrateSize, number>> {
  const out: Partial<Record<CrateSize, number>> = {}
  for (const size of CRATE_SIZES) {
    if (allowed && !allowed.includes(size)) continue
    const [a, h, b] = CRATE[size]
    let n = 0
    for (const [w, gh, l, cap] of grids) {
      if (cap && size > cap) continue
      const layers = Math.floor(gh / h)
      n += layers * Math.max(Math.floor(w / a) * Math.floor(l / b), Math.floor(w / b) * Math.floor(l / a))
    }
    if (n > 0) out[size] = n
  }
  return out
}

export const maxCrate = (c: ShipCargo | undefined) => (c?.sizes.length ? Math.max(...c.sizes) : null)

// the game's list, else the sizes the grids can physically take
export function holdCrateSizes(hold: { w: number; h: number; l: number; box: number | null }[], c: ShipCargo | undefined): CrateSize[] {
  return c?.sizes ?? CRATE_SIZES.filter((size) => hold.some((g) => crateCounts([[g.w, g.h, g.l, g.box ?? undefined]], [size])[size]))
}
