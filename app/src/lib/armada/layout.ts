// stage layout: ships at one scale, as big as the format allows, in tidy rows under group titles, or where the player
// put them. Pure, in stage units, shared by the page and the export
import type { Entry } from './entries'
import { FORMATS, type FormatId, type LabelSize, type Scene } from './model'

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface PlacedShip {
  id: string
  // the render is drawn a little larger since it carries a halo
  box: Box
  // caption centre, top and both lines cut to fit
  label: { cx: number; y: number; name: string; sub: string } | null
  // size set by hand, relative to the scene's scale
  s?: number
}

export interface PlacedHeader {
  text: string
  x: number
  y: number
  w: number
}

export interface Layout {
  W: number
  H: number
  // type and margin scale, 1 on the 16:9 stage
  u: number
  // stage units per metre (for a 30 m ship when the scale is not true)
  k: number
  ships: PlacedShip[]
  headers: PlacedHeader[]
  // some ships were resized by hand, so they are not all at one scale
  perspective: boolean
  // between the title and the foot of the picture
  area: Box
  font: { name: number; sub: number; header: number }
}

// text width in stage units, for a size and weight of the display font
export type Measure = (text: string, px: number, weight: number) => number

// good enough without a canvas (tests, server) since Rajdhani is narrow
export const roughMeasure: Measure = (text, px, weight) => text.length * px * (weight >= 700 ? 0.52 : 0.48)

const SIZE: Record<LabelSize, number> = { s: 0.8, m: 1, l: 1.3 }
// m; a ship this long keeps its size whatever the scale
const REF = 30
const SOFT = 0.55

function scaleFactor(e: Pick<Entry, 'len' | 'mw' | 'ar' | 'rot'>, scale: Scene['scale']): number {
  if (scale === 'soft') return Math.pow(Math.max(e.len, 1) / REF, SOFT - 1)
  if (scale === 'equal') return REF / Math.max(1, e.rot ? e.mw * e.ar : e.mw)
  return 1
}

// type shrinks with the fleet: five ships read from afar, a hundred still fit
function nameSize(n: number): number {
  if (n <= 8) return 30
  if (n <= 16) return 26
  if (n <= 30) return 22
  if (n <= 50) return 19
  if (n <= 80) return 16
  return 14
}

export function fitText(text: string, max: number, px: number, weight: number, measure: Measure): string {
  if (measure(text, px, weight) <= max) return text
  let cut = text
  while (cut.length > 1 && measure(`${cut.trimEnd()}…`, px, weight) > max) cut = cut.slice(0, -1)
  return `${cut.trimEnd()}…`
}

const displayName = (e: Pick<Entry, 'name' | 'count'>) => (e.count > 1 ? `${e.name} ×${e.count}` : e.name)

interface Cell {
  e: Entry
  // the ship, then its cell with the caption
  w: number
  h: number
  cw: number
  name: string
  sub: string
}

interface Metrics {
  u: number
  area: Box
  font: Layout['font']
  labelH: number
  gapX: number
  gapY: number
  groupGap: number
  headerH: number
  min: number
}

// 1 on the 16:9 stage
const unit = (W: number, H: number) => Math.min(1.15, Math.max(0.7, Math.min(W, H) / 1125))

function metrics(scene: Scene, count: number, W: number, H: number): Metrics {
  const u = unit(W, H)
  const pad = 56 * u
  const top = pad + (scene.title ? 74 * u : 0) + (scene.subtitle ? 34 * u : 0) + (scene.title || scene.subtitle ? 14 * u : 0)
  const foot = pad + 46 * u
  const name = scene.labels === 'none' ? 0 : nameSize(count) * SIZE[scene.labelSize] * u * (scene.arrange === 'free' ? scene.textScale : 1)
  const sub = scene.labels === 'full' ? name * 0.72 : 0
  return {
    u,
    area: { x: pad, y: top, w: W - 2 * pad, h: H - top - foot },
    font: { name, sub, header: Math.max(18, nameSize(count) * 0.95) * u },
    labelH: name ? name * 1.3 + (sub ? sub * 1.25 : 0) + 6 * u : 0,
    gapX: 26 * u,
    gapY: 20 * u,
    groupGap: 64 * u,
    headerH: 0,
    // a 4 m snub stays a visible speck instead of vanishing
    min: 16 * u,
  }
}

function cellOf(e: Entry, k: number, scene: Scene, m: Metrics, measure: Measure, f = 1): Cell {
  const w = Math.max(m.min, e.mw * scaleFactor(e, scene.scale) * k * f)
  const h = w * e.ar
  if (!m.font.name) return { e, w, h, cw: w, name: '', sub: '' }
  // a caption is never much wider than its ship, so long names are cut
  const max = Math.max(w, m.font.name * 9)
  const name = fitText(displayName(e), max, m.font.name, 700, measure)
  // fall back to the short subtitle before cutting it
  const sub = !m.font.sub ? '' : measure(e.sub, m.font.sub, 500) <= max ? e.sub : fitText(e.subShort, max, m.font.sub, 500, measure)
  const lw = Math.max(measure(name, m.font.name, 700), sub ? measure(sub, m.font.sub, 500) : 0)
  return { e, w, h, cw: Math.max(w, lw), name, sub }
}

interface Block {
  title: string
  rows: Cell[][]
  w: number
  h: number
}

const rowWidth = (row: Cell[], gap: number) => row.reduce((a, c) => a + c.cw, 0) + gap * Math.max(0, row.length - 1)
const rowHeight = (row: Cell[]) => Math.max(...row.map((c) => c.h))

function wrap(cells: Cell[], max: number, gap: number): Cell[][] | null {
  const rows: Cell[][] = []
  let row: Cell[] = []
  let x = 0
  for (const c of cells) {
    if (c.cw > max) return null
    if (row.length && x + gap + c.cw > max) {
      rows.push(row)
      row = []
      x = 0
    }
    x += (row.length ? gap : 0) + c.cw
    row.push(c)
  }
  if (row.length) rows.push(row)
  return rows
}

// narrowest wrap with the same row count, so no lone ship on the last row
function balance(cells: Cell[], rows: Cell[][], max: number, gap: number): Cell[][] {
  if (rows.length < 2) return rows
  let lo = Math.max(...cells.map((c) => c.cw))
  let hi = max
  let best = rows
  for (let i = 0; i < 18; i += 1) {
    const mid = (lo + hi) / 2
    const r = wrap(cells, mid, gap)
    if (r && r.length <= rows.length) {
      best = r
      hi = mid
    } else lo = mid
  }
  return best
}

interface Packed {
  shelves: Block[][]
  height: number
}

function pack(groups: { title: string; cells: Cell[] }[], m: Metrics, measure: Measure, even: boolean): Packed | null {
  const shelves: Block[][] = []
  let used = 0
  for (const g of groups) {
    const head = g.title ? m.font.header * 1.7 : 0
    let rows = wrap(g.cells, m.area.w, m.gapX)
    if (!rows) return null
    if (even) rows = balance(g.cells, rows, m.area.w, m.gapX)
    const titleW = g.title ? measure(g.title.toUpperCase(), m.font.header, 700) + 8 : 0
    const w = Math.min(m.area.w, Math.max(titleW, ...rows.map((r) => rowWidth(r, m.gapX))))
    const h = head + rows.reduce((a, r) => a + rowHeight(r) + m.labelH, 0) + m.gapY * (rows.length - 1)
    const block: Block = { title: g.title, rows, w, h }
    const shelf = shelves[shelves.length - 1]
    // a short group sits beside the previous one when both fit on one row
    if (shelf && rows.length === 1 && shelf.every((b) => b.rows.length === 1) && used + m.groupGap + w <= m.area.w) {
      shelf.push(block)
      used += m.groupGap + w
    } else {
      shelves.push([block])
      used = w
    }
  }
  const height = shelves.reduce((a, s) => a + Math.max(...s.map((b) => b.h)), 0) + m.gapY * 1.6 * Math.max(0, shelves.length - 1)
  return height <= m.area.h ? { shelves, height } : null
}

function groupsOf(entries: Entry[], k: number, scene: Scene, m: Metrics, measure: Measure) {
  const groups: { title: string; cells: Cell[] }[] = []
  for (const e of entries) {
    const last = groups[groups.length - 1]
    const cell = cellOf(e, k, scene, m, measure)
    if (last && last.title === e.groupName) last.cells.push(cell)
    else groups.push({ title: e.groupName, cells: [cell] })
  }
  return groups
}

// ships align on their keel, except in top or bottom view where they are centred on the row
const centred = (scene: Scene) => scene.view === 'top' || scene.view === 'bottom'

function auto(entries: Entry[], scene: Scene, m: Metrics, measure: Measure): { k: number; ships: PlacedShip[]; headers: PlacedHeader[] } {
  const attempt = (k: number, even = false) => pack(groupsOf(entries, k, scene, m, measure), m, measure, even)
  let lo = 0.005
  let hi = 400
  if (!attempt(lo)) return { k: 0, ships: [], headers: [] }
  for (let i = 0; i < 30; i += 1) {
    const mid = (lo + hi) / 2
    if (attempt(mid)) lo = mid
    else hi = mid
  }
  const packed = attempt(lo, true) ?? attempt(lo)!
  const ships: PlacedShip[] = []
  const headers: PlacedHeader[] = []
  const free = m.area.h - packed.height
  const between = packed.shelves.length > 1 ? Math.min(free / (packed.shelves.length + 1), 70 * m.u) : 0
  let y = m.area.y + (free - between * (packed.shelves.length - 1)) / 2
  for (const shelf of packed.shelves) {
    const shelfW = shelf.reduce((a, b) => a + b.w, 0) + m.groupGap * (shelf.length - 1)
    const shelfH = Math.max(...shelf.map((b) => b.h))
    let bx = m.area.x + (m.area.w - shelfW) / 2
    for (const b of shelf) {
      let by = y
      if (b.title) {
        headers.push({ text: b.title, x: bx, y: by, w: b.w })
        by += m.font.header * 1.7
      }
      for (const row of b.rows) {
        // groups side by side share a baseline
        const rh = b.rows.length === 1 ? Math.max(...shelf.map((o) => rowHeight(o.rows[0]))) : rowHeight(row)
        let x = bx + (b.w - rowWidth(row, m.gapX)) / 2
        for (const c of row) {
          const box = { x: x + (c.cw - c.w) / 2, y: by + (centred(scene) ? (rh - c.h) / 2 : rh - c.h), w: c.w, h: c.h }
          ships.push({ id: c.e.id, box, label: m.font.name ? { cx: x + c.cw / 2, y: by + rh + 6 * m.u, name: c.name, sub: c.sub } : null })
          x += c.cw + m.gapX
        }
        by += rh + m.labelH + m.gapY
      }
      bx += b.w + m.groupGap
    }
    y += shelfH + m.gapY * 1.6 + between
  }
  return { k: lo, ships, headers }
}

export function layoutScene(entries: Entry[], scene: Scene, measure: Measure = roughMeasure): Layout {
  const { w: W, h: H } = FORMATS[scene.format]
  const list = entries.filter((e) => e.mw > 0 && e.ar > 0)
  const m = metrics(scene, list.length, W, H)
  const base = { W, H, u: m.u, area: m.area, font: m.font }
  if (!list.length) return { ...base, k: 0, ships: [], headers: [], perspective: false }
  const tidy = auto(list, scene, m, measure)
  if (scene.arrange === 'auto') return { ...base, ...tidy, perspective: false }
  // free layout keeps each ship where it was put; ships added since take their tidy position
  const fallback = new Map(tidy.ships.map((p) => [p.id, p]))
  const ships = list
    .map((e): PlacedShip => {
      const c = cellOf(e, scene.zoom, scene, m, measure, e.s)
      const at = e.pos ?? centre(fallback.get(e.id)?.box ?? { x: W / 2, y: H / 2, w: 0, h: 0 })
      const box = { x: at.x - c.w / 2, y: at.y - c.h / 2, w: c.w, h: c.h }
      return { id: e.id, box, s: e.s, label: m.font.name ? { cx: at.x, y: box.y + box.h + 6 * m.u, name: c.name, sub: c.sub } : null }
    })
    .sort((a, b) => zOf(list, a.id) - zOf(list, b.id))
  return { ...base, k: scene.zoom, ships, headers: [], perspective: list.some((e) => e.s !== 1) }
}

const zOf = (list: Entry[], id: string) => list.find((e) => e.id === id)?.z ?? 0
export const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })

// turns the tidy layout into hand positions when the player starts moving ships; group titles become free texts
export function freeze(scene: Scene, layout: Layout, newId: () => string): Pick<Scene, 'arrange' | 'zoom' | 'textScale' | 'ships' | 'texts'> {
  const ships = { ...scene.ships }
  layout.ships.forEach((p, i) => {
    const c = centre(p.box)
    const { s: _s, ...kept } = ships[p.id] ?? {}
    ships[p.id] = {
      ...kept,
      x: Math.round(c.x * 10) / 10,
      y: Math.round(c.y * 10) / 10,
      z: i,
      ...(p.s && Math.abs(p.s - 1) > 0.001 ? { s: Math.round(p.s * 1000) / 1000 } : {}),
    }
  })
  const texts = [
    ...scene.texts,
    ...layout.headers.map((h) => ({ id: newId(), text: h.text, x: Math.round(h.x), y: Math.round(h.y), size: Math.round(layout.font.header) })),
  ]
  return { arrange: 'free', zoom: Math.round(layout.k * 1000) / 1000, textScale: 1, ships, texts: texts.slice(0, 24) }
}

// a round number of metres, about a sixth of the stage width
export function rulerMetres(k: number, W: number): number {
  if (!(k > 0)) return 0
  const target = W / 6 / k
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000]
  return steps.reduce((best, s) => (Math.abs(s - target) < Math.abs(best - target) ? s : best), steps[0])
}

// hand placements keep their arrangement, scaled around the centre to fit the new stage
export function reformat(scene: Scene, format: FormatId): Scene {
  if (scene.format === format) return scene
  const from = FORMATS[scene.format]
  const to = FORMATS[format]
  if (scene.arrange !== 'free') return { ...scene, format }
  const f = Math.min(to.w / from.w, to.h / from.h)
  const x = (v: number) => Math.round((to.w / 2 + (v - from.w / 2) * f) * 10) / 10
  const y = (v: number) => Math.round((to.h / 2 + (v - from.h / 2) * f) * 10) / 10
  const ships: Scene['ships'] = {}
  for (const [id, s] of Object.entries(scene.ships)) ships[id] = s.x !== undefined && s.y !== undefined ? { ...s, x: x(s.x), y: y(s.y) } : s
  return {
    ...scene,
    format,
    zoom: Math.round(scene.zoom * f * 1000) / 1000,
    // captions keep their size relative to the ships
    textScale: Math.round(((scene.textScale * f * unit(from.w, from.h)) / unit(to.w, to.h)) * 1000) / 1000,
    ships,
    texts: scene.texts.map((t) => ({ ...t, x: x(t.x), y: y(t.y), size: Math.max(14, Math.round(t.size * f)) })),
    frames: scene.frames.map((b) => ({
      ...b,
      x: x(b.x),
      y: y(b.y),
      w: Math.round(b.w * f * 10) / 10,
      h: Math.round(b.h * f * 10) / 10,
      size: Math.max(14, Math.round(b.size * f)),
    })),
  }
}
