// The board's grid: 12 columns, rows of a fixed height, every block pulled up as far as it goes (no hole under a
// short block, nothing overlaps). A layout is a reading order: each block, in turn, sits just under the blocks
// already placed in its columns. Moving a block is choosing where it enters that order; the rest follows

export const DASH_COLS = 12
export const DASH_MIN_W = 3
export const DASH_MIN_H = 3
export const DASH_MAX_H = 60
// the height counted for a block not measured yet (h 0)
const DASH_AUTO_H = 10

interface Box {
  key: string
  x: number
  y: number
  w: number
  h: number
}

export const spanOf = (b: Box) => b.h || DASH_AUTO_H
const across = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w
const byPlace = (a: Box, b: Box) => a.y - b.y || a.x - b.x

// each block in turn, right under the lowest block already placed in its columns
function pack<T extends Box>(order: T[]): T[] {
  const out: T[] = []
  for (const b of order) {
    const y = out.reduce((low, o) => (across(o, b) ? Math.max(low, o.y + spanOf(o)) : low), 0)
    out.push({ ...b, y })
  }
  return out
}

export const arrange = <T extends Box>(items: T[]) => pack([...items].sort(byPlace))

export const bottomOf = (items: Box[]) => items.reduce((low, b) => Math.max(low, b.y + spanOf(b)), 0)

// a block on the move or growing enters the order before every block whose middle its top has not passed: dragged
// up into a block's upper half it goes above it, down past its middle it goes under. `from` is the board as it was
// when the gesture began, so the others do not shuffle under the pointer
function enter<T extends Box>(from: T[], lead: T): T[] {
  const rest = from.filter((b) => b.key !== lead.key).sort(byPlace)
  let i = rest.findIndex((b) => across(b, lead) && lead.y <= b.y + spanOf(b) / 2)
  // only blocks sharing columns depend on each other's place in the order
  if (i < 0) i = rest.length
  return pack([...rest.slice(0, i), lead, ...rest.slice(i)])
}

export function moveTo<T extends Box>(from: T[], key: string, x: number, y: number): T[] {
  const lead = from.find((b) => b.key === key)
  return lead ? enter(from, { ...lead, x: clampX(x, lead.w), y: Math.max(0, y) }) : from
}

export function resizeTo<T extends Box>(from: T[], key: string, w: number, h: number): T[] {
  const lead = from.find((b) => b.key === key)
  if (!lead) return from
  return enter(from, { ...lead, w: Math.min(DASH_COLS - lead.x, Math.max(DASH_MIN_W, w)), h: Math.min(DASH_MAX_H, Math.max(DASH_MIN_H, h)) })
}

// with the keyboard: up or down past the blocks in the same columns, until it shows (a wide block under two narrow
// ones goes above both)
export function step<T extends Box>(items: T[], key: string, dir: -1 | 1): T[] {
  const order = [...items].sort(byPlace)
  const i = order.findIndex((b) => b.key === key)
  if (i < 0) return items
  const rest = order.filter((b) => b.key !== key)
  for (let j = i + dir; j >= 0 && j < order.length; j += dir) {
    if (!across(order[j], order[i])) continue
    // without the lead, the block passed sits at j going up and at j - 1 going down: the lead lands at j either way
    const next = pack([...rest.slice(0, j), order[i], ...rest.slice(j)])
    if (next.find((b) => b.key === key)!.y !== order[i].y) return next
  }
  return items
}

const clampX = (x: number, w: number) => Math.min(DASH_COLS - w, Math.max(0, Math.round(x)))

// where a new block goes: the first place it fits from the top of the last row down, so it lands at the end
export function nextSpot(items: Box[], w: number): { x: number; y: number } {
  const from = items.reduce((top, b) => Math.max(top, b.y), 0)
  for (let y = from; ; y++) {
    for (let x = 0; x + w <= DASH_COLS; x++) {
      const box = { key: '', x, y, w, h: DASH_AUTO_H }
      if (!items.some((b) => across(b, box) && b.y < y + DASH_AUTO_H && y < b.y + spanOf(b))) return { x, y }
    }
  }
}
