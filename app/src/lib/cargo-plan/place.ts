// places each crate in a hold grid, one at a time, biggest first, on the lowest flat spot (as the game loads them,
// layer by layer, turned as needed), so what the plan says fits does fit
import { CRATE, CRATE_SIZES, type CrateSize } from '../ships/cargo'

// a hold grid in SCU cubes, with the biggest crate the game lets in
export interface Bay {
  w: number
  h: number
  l: number
  box: number | null
}

// crate count per size
export type Crates = Partial<Record<CrateSize, number>>

export interface Load {
  id: string
  crates: Crates
  // the player's chosen bay, null lets the plan pick
  bay: number | null
}

// in SCU cubes from the bay's back left floor corner (same layout as src/lib/ships/packing.ts)
export interface Put {
  load: string
  size: CrateSize
  bay: number
  x: number
  y: number
  z: number
  w: number
  h: number
  l: number
}

export interface Left {
  load: string
  size: CrateSize
  // size = no bay takes a crate that big, room = the bays that do are full
  why: 'size' | 'room'
}

interface Plan {
  put: Put[]
  left: Left[]
  // SCU placed in each bay
  used: number[]
}

export const scuOf = (c: Crates) => CRATE_SIZES.reduce((a, s) => a + s * (c[s] ?? 0), 0)
export const countOf = (c: Crates) => CRATE_SIZES.reduce((a, s) => a + (c[s] ?? 0), 0)

// height map of a bay; crates only go where the whole footprint is level
class Floor {
  top: Int16Array
  constructor(
    readonly w: number,
    readonly h: number,
    readonly l: number,
  ) {
    this.top = new Int16Array(w * l)
  }

  // lowest spot, then furthest back, then leftmost; null when none
  spot(size: CrateSize): { x: number; y: number; z: number; w: number; h: number; l: number } | null {
    const [a, ch, b] = CRATE[size]
    const turns: [number, number][] =
      a === b
        ? [[a, b]]
        : [
            [a, b],
            [b, a],
          ]
    let best: { x: number; y: number; z: number; w: number; h: number; l: number } | null = null
    for (const [fw, fl] of turns) {
      for (let z = 0; z + fl <= this.l; z += 1) {
        for (let x = 0; x + fw <= this.w; x += 1) {
          const y = this.top[z * this.w + x]
          if (y + ch > this.h) continue
          if (best && (y > best.y || (y === best.y && (z > best.z || (z === best.z && x >= best.x))))) continue
          if (this.flat(x, z, fw, fl, y)) best = { x, y, z, w: fw, h: ch, l: fl }
        }
      }
    }
    return best
  }

  private flat(x: number, z: number, fw: number, fl: number, y: number) {
    for (let j = 0; j < fl; j += 1) for (let i = 0; i < fw; i += 1) if (this.top[(z + j) * this.w + x + i] !== y) return false
    return true
  }

  fill(p: { x: number; y: number; z: number; w: number; h: number; l: number }) {
    for (let j = 0; j < p.l; j += 1) for (let i = 0; i < p.w; i += 1) this.top[(p.z + j) * this.w + p.x + i] = p.y + p.h
  }
}

const takes = (bay: Bay, sizes: readonly CrateSize[], size: CrateSize) => sizes.includes(size) && (!bay.box || size <= bay.box)

export function planBays(bays: Bay[], sizes: readonly CrateSize[], loads: Load[]): Plan {
  const floors = bays.map((b) => new Floor(b.w, b.h, b.l))
  const put: Put[] = []
  const left: Left[] = []
  const used = bays.map(() => 0)
  const home = new Map<string, number[]>()
  // biggest first; the sort is stable, so loads keep their order within a size
  const crates = loads.flatMap((ld, order) => CRATE_SIZES.flatMap((size) => Array.from({ length: ld.crates[size] ?? 0 }, () => ({ ld, size, order }))))
  crates.sort((p, q) => q.size - p.size || p.order - q.order)
  for (const { ld, size } of crates) {
    const fixed = ld.bay != null && ld.bay >= 0 && ld.bay < bays.length ? [ld.bay] : null
    const open = (fixed ?? bays.map((_, i) => i)).filter((i) => takes(bays[i], sizes, size))
    if (!open.length) {
      left.push({ load: ld.id, size, why: 'size' })
      continue
    }
    // bays this delivery already uses come first, so its crates stay together
    const mine = home.get(ld.id) ?? []
    const order = [...mine.filter((i) => open.includes(i)), ...open.filter((i) => !mine.includes(i))]
    let done = false
    for (const i of order) {
      const s = floors[i].spot(size)
      if (!s) continue
      floors[i].fill(s)
      put.push({ load: ld.id, size, bay: i, ...s })
      used[i] += size
      if (!mine.includes(i)) home.set(ld.id, [...mine, i])
      done = true
      break
    }
    if (!done) left.push({ load: ld.id, size, why: 'room' })
  }
  return { put, left, used }
}

// biggest allowed crates first, smaller ones for the rest
export function splitScu(total: number, biggest: CrateSize, sizes: readonly CrateSize[]): Crates {
  const out: Crates = {}
  let rest = Math.max(0, Math.floor(total))
  for (const size of [...CRATE_SIZES].reverse()) {
    if (size > biggest || !sizes.includes(size)) continue
    const n = Math.floor(rest / size)
    if (n) out[size] = n
    rest -= n * size
  }
  return out
}
