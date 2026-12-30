// crates placed in the cargo grids, laid flat, turned on the floor as needed and stacked in layers.
// one size gets as many crates as the grids hold; mix gets the most SCU, biggest crates first and small ones in the gaps
import { CRATE, CRATE_SIZES, type CrateSize } from './cargo'
import type { HoldGrid } from './types'

export type PackMode = 'mix' | CrateSize

// a crate in its grid, in SCU cubes from the grid's back left floor corner: x across, y up, z along the grid
export interface Placed {
  size: CrateSize
  x: number
  y: number
  z: number
  w: number
  h: number
  l: number
}

interface Packing {
  // in drawing order, back to front (see paintOrder)
  crates: Placed[]
  scu: number
  counts: Partial<Record<CrateSize, number>>
}

// x, z its corner, a × b its size along x and z; y the height it stands at, when not on the floor
interface Rect {
  x: number
  z: number
  a: number
  b: number
  y?: number
}

// crate footprint in one layer; stack counts crates piled in it (two 1 SCU high crates in a 2 high layer)
interface Piece {
  size: CrateSize
  a: number
  b: number
  stack: number
}

// best guillotine tiling of a w × l floor: the most floor covered, then the fewest crates, then the biggest ones.
// exact on every hold of the game, and never worse than one orientation for the whole floor
function tile(w: number, l: number, pieces: Piece[]): (Rect & { p: Piece })[] {
  const n = (w + 1) * (l + 1)
  const area = new Float64Array(n)
  const count = new Float64Array(n)
  const big = new Float64Array(n)
  // how each rectangle is filled: 0 empty, 1 + 2i (+1 turned) piece i, -i cut across x at i, -1000 - j cut along z at j
  const how = new Int32Array(n)
  const at = (x: number, y: number) => x * (l + 1) + y
  for (let x = 1; x <= w; x += 1) {
    for (let y = 1; y <= l; y += 1) {
      const k = at(x, y)
      let ba = 0
      let bc = 0
      let bb = 0
      let bh = 0
      const offer = (a: number, c: number, b: number, h: number) => {
        if (a > ba || (a === ba && (c < bc || (c === bc && b > bb)))) [ba, bc, bb, bh] = [a, c, b, h]
      }
      pieces.forEach((p, i) => {
        if (p.a === x && p.b === y) offer(x * y, p.stack, p.size * p.size * p.stack, 1 + 2 * i)
        else if (p.b === x && p.a === y) offer(x * y, p.stack, p.size * p.size * p.stack, 2 + 2 * i)
      })
      for (let i = 1; i <= x >> 1; i += 1) {
        const [u, v] = [at(i, y), at(x - i, y)]
        offer(area[u] + area[v], count[u] + count[v], big[u] + big[v], -i)
      }
      for (let j = 1; j <= y >> 1; j += 1) {
        const [u, v] = [at(x, j), at(x, y - j)]
        offer(area[u] + area[v], count[u] + count[v], big[u] + big[v], -1000 - j)
      }
      area[k] = ba
      count[k] = bc
      big[k] = bb
      how[k] = bh
    }
  }
  const out: (Rect & { p: Piece })[] = []
  const walk = (x0: number, z0: number, x: number, y: number) => {
    const h = how[at(x, y)]
    if (h > 0) out.push({ x: x0, z: z0, a: x, b: y, p: pieces[(h - 1) >> 1] })
    else if (h > -1000 && h < 0) {
      walk(x0, z0, -h, y)
      walk(x0 - h, z0, x + h, y)
    } else if (h <= -1000) {
      const j = -1000 - h
      walk(x0, z0, x, j)
      walk(x0, z0 + j, x, y - j)
    }
  }
  if (w > 0 && l > 0) walk(0, 0, w, l)
  return paintOrder(out)
}

// back to front for a view from the front right and above (+x, +z): a rectangle behind another on either axis comes
// first, and of two stacked ones the lower. Disjoint rectangles always have such an order (layers are drawn bottom up)
export function paintOrder<T extends Rect>(list: T[]): T[] {
  const n = list.length
  const after: number[][] = list.map(() => [])
  const before = new Int32Array(n)
  for (let i = 0; i < n; i += 1) {
    const p = list[i]
    for (let j = 0; j < n; j += 1) {
      const q = list[j]
      if (i === j) continue
      const under = (p.y ?? 0) < (q.y ?? 0) && p.x < q.x + q.a && q.x < p.x + p.a && p.z < q.z + q.b && q.z < p.z + p.b
      if ((p.x + p.a <= q.x && p.z < q.z + q.b) || (p.z + p.b <= q.z && p.x < q.x + q.a) || under) {
        after[i].push(j)
        before[j] += 1
      }
    }
  }
  const ready = list.map((_, i) => i).filter((i) => !before[i])
  const out: T[] = []
  while (ready.length) {
    const i = ready.shift()!
    out.push(list[i])
    for (const j of after[i]) if (--before[j] === 0) ready.push(j)
  }
  return out.length === n ? out : list
}

const piece = (size: CrateSize, stack: number): Piece => ({ size, a: CRATE[size][0], b: CRATE[size][2], stack })

const gridSizes = (g: Pick<HoldGrid, 'box'>, sizes: readonly CrateSize[]) => sizes.filter((s) => !g.box || s <= g.box)

// crates two cubes high (8 SCU and up) go in layers of two, smaller crates stacked by two in their gaps, then a last
// layer of small crates if the grid is an odd number of cubes high
function packGrid(g: Pick<HoldGrid, 'w' | 'h' | 'l' | 'box'>, mode: PackMode, sizes: readonly CrateSize[]): Packing {
  const ok = gridSizes(g, sizes).filter((s) => mode === 'mix' || s === mode)
  const tall = ok.filter((s) => CRATE[s][1] === 2)
  const flat = ok.filter((s) => CRATE[s][1] === 1)
  const crates: Placed[] = []
  const lay = (y: number, plan: (Rect & { p: Piece })[]) => {
    for (const { x, z, a, b, p } of plan) {
      const h = CRATE[p.size][1]
      for (let k = 0; k < p.stack; k += 1) crates.push({ size: p.size, x, y: y + k * h, z, w: a, h, l: b })
    }
  }
  let y = 0
  if (tall.length && g.h >= 2) {
    const plan = tile(g.w, g.l, [...tall.map((s) => piece(s, 1)), ...flat.map((s) => piece(s, 2))])
    for (; y + 2 <= g.h; y += 2) lay(y, plan)
  }
  if (flat.length && y < g.h) {
    const pieces = flat.map((s) => piece(s, 1))
    const plan = tile(g.w, g.l, pieces)
    for (; y < g.h; y += 1) lay(y, plan)
  }
  const counts: Partial<Record<CrateSize, number>> = {}
  for (const c of crates) counts[c.size] = (counts[c.size] ?? 0) + 1
  return { crates, scu: crates.reduce((a, c) => a + c.size, 0), counts }
}

// identical grids count as many times as they are there
export function packHold(hold: HoldGrid[], mode: PackMode, sizes: readonly CrateSize[]) {
  const grids = hold.map((g) => packGrid(g, mode, sizes))
  const counts: Partial<Record<CrateSize, number>> = {}
  grids.forEach((p, i) => {
    for (const s of CRATE_SIZES) if (p.counts[s]) counts[s] = (counts[s] ?? 0) + p.counts[s]! * hold[i].n
  })
  return { grids, counts, scu: grids.reduce((a, p, i) => a + p.scu * hold[i].n, 0) }
}

// ---------------------------------------------------------------- where the grids sit

// in SCU cubes; g is the grid's index in the hold, name its game port, y its floor height (above 0 for a grid set
// over another)
interface Slot extends Rect {
  g: number
  // place in the hold's list of every physical grid (game file order, as in « Grille n »)
  i: number
  name: string | null
  y: number
}

// what a port name says about its place: side -1 left, 0 middle, 1 right; along the ship 0 front, 1 middle, 2 rear;
// a module number; up: top (true) or bottom (false); what is left of the name groups the grids of a same kind
function hint(name: string | null) {
  const words = (name ?? '').toLowerCase().split(/[^a-z0-9]+/)
  let side: number | null = null
  let along: number | null = null
  let index: number | null = null
  let up: boolean | null = null
  const rest: string[] = []
  for (const w of words) {
    // top and bottom stay in the kind too: they order the grids of a side like the other words
    if (/^(top|bot|bottom)$/.test(w)) up = w === 'top'
    if (/^(left|port|l)$/.test(w)) side = -1
    else if (/^(right|starboard|r)$/.test(w)) side = 1
    else if (/^(front|fore|forward|nose|bow)$/.test(w)) along = 0
    else if (/^(rear|back|aft|tail|stern)$/.test(w)) along = 2
    else if (/^(mid|middle|center|centre)$/.test(w)) {
      if (along == null && w === 'mid') along = 1
      else side = side ?? 0
    } else if (/^\d+$/.test(w)) index = Number(w)
    else if (w && !/^(hardpoint|cargo|cargogrid|grid|cargo\d)$/.test(w)) rest.push(w)
  }
  return { side, along, index, up, kind: rest.join('_') }
}

// top or bottom blanked, so a top grid matches the bottom one under it
const level = (name: string | null) => (name ?? '').toLowerCase().replace(/(^|[^a-z])(top|bot|bottom)(?=[^a-z]|$)/g, '$1#')

const GAP = 1

// the ship's front is towards -z, its left towards -x. The game files give no position, so port names (front, rear,
// left, right, module numbers) set a rough layout, else grids sit side by side. A top grid with a bottom twin
// (cargoplate_top_left over cargoplate_bot_left) stands over it
export function layoutHold(hold: HoldGrid[]): Slot[] {
  const all = hold.flatMap((g, i) => Array.from({ length: g.n }, (_, k) => ({ g: i, w: g.w, l: g.l, name: g.names?.[k] ?? null })))
  // (`i` of a slot is its index in this list)
  const hints = all.map((s) => hint(s.name))
  // top grid -> the bottom one it stands on
  const over = new Map<number, number>()
  const bottoms = all.map((_, i) => i).filter((i) => hints[i].up === false)
  all.forEach((s, i) => {
    if (!hints[i].up) return
    const j = bottoms.findIndex((k) => level(all[k].name) === level(s.name))
    if (j >= 0) over.set(i, bottoms.splice(j, 1)[0])
  })
  const floor = all.map((_, i) => i).filter((i) => !over.has(i))
  const placed = floor.some((i) => hints[i].side != null || hints[i].along != null || hints[i].index != null)
  // rows across the ship, front to rear, one per place along the ship and module number
  const rows = new Map<string, number[]>()
  floor.forEach((i) => {
    const h = hints[i]
    const key = placed ? `${h.along ?? 1}|${String(h.index ?? 0).padStart(3, '0')}` : '1|000'
    rows.set(key, [...(rows.get(key) ?? []), i])
  })
  const keys = [...rows.keys()].sort()
  let list = keys.map((k) => rows.get(k)!)
  // no hint: wrap the row of grids so the floor stays roughly twice as wide as deep
  if (!placed) {
    const area = floor.reduce((a, i) => a + (all[i].w + GAP) * (all[i].l + GAP), 0)
    const width = Math.max(...floor.map((i) => all[i].w), Math.sqrt(area * 2))
    const one = list[0]
    list = []
    let cur: number[] = []
    let x = 0
    for (const i of one) {
      if (cur.length && x + all[i].w > width) {
        list.push(cur)
        cur = []
        x = 0
      }
      cur.push(i)
      x += all[i].w + GAP
    }
    list.push(cur)
  }
  const out: Slot[] = []
  const at = new Map<number, Slot>()
  let z = 0
  for (const row of list) {
    // left side outer first, the middle, then the right side mirrored
    const kindOrder = (i: number) => hints[i].kind.length
    const left = row.filter((i) => hints[i].side === -1).sort((a, b) => kindOrder(a) - kindOrder(b))
    const mid = row.filter((i) => hints[i].side == null || hints[i].side === 0)
    const right = row.filter((i) => hints[i].side === 1).sort((a, b) => kindOrder(b) - kindOrder(a))
    const order = [...left, ...mid, ...right]
    const width = order.reduce((a, i) => a + all[i].w, 0) + GAP * (order.length - 1)
    const depth = Math.max(...order.map((i) => all[i].l))
    let x = -width / 2
    for (const i of order) {
      const s = all[i]
      const slot = { g: s.g, i, name: s.name, x, y: 0, z: z + (depth - s.l) / 2, a: s.w, b: s.l }
      out.push(slot)
      at.set(i, slot)
      x += s.w + GAP
    }
    z += depth + GAP
  }
  // the top grids, centred over their twin, a cube above it
  for (const [i, j] of over) {
    const [s, t] = [all[i], at.get(j)!]
    out.push({ g: s.g, i, name: s.name, x: t.x + (t.a - s.w) / 2, y: t.y + hold[t.g].h + GAP, z: t.z + (t.b - s.l) / 2, a: s.w, b: s.l })
  }
  return paintOrder(out)
}
