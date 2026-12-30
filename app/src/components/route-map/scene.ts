import type { CartLine, MapSystem } from '@/lib/cart/types'
import type { useT } from '@/i18n/client'
import { polar } from '@/lib/starmap/sketch'
import { worldOf, type Layout, type Route } from './layout'
import { KIND_ORDER, NARROW, type Poi, type Pt, type View } from './types'

// label widths, measured once with the page's fonts (a rough guess before the first paint)
let pen: CanvasRenderingContext2D | null = null
let faces: { display: string; body: string } | null = null
const widths = new Map<string, number>()
function textWidth(s: string, size: number, display = false) {
  const key = `${size}|${display ? 1 : 0}|${s}`
  const hit = widths.get(key)
  if (hit !== undefined) return hit
  pen ??= typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d')
  if (!pen) return s.length * size * 0.52
  // label fonts (route-map.css, globals.css: planets and moons in the display face)
  faces ??= (() => {
    const css = getComputedStyle(document.documentElement)
    return {
      display: css.getPropertyValue('--font-display').trim() || "'Big Shoulders Display', 'Barlow', sans-serif",
      body: css.getPropertyValue('--font-body').trim() || "'Barlow', system-ui, sans-serif",
    }
  })()
  pen.font = `600 ${size}px ${display ? faces.display : faces.body}`
  const w = pen.measureText(s).width
  widths.set(key, w)
  return w
}

// everything the frame draws, in screen pixels: worlds, places, labels and legs
export function sceneOf({
  sys,
  layout,
  route,
  lines,
  view,
  size,
  fit,
  active,
  shops,
  t,
}: {
  sys: MapSystem
  layout: Layout
  route: Route
  lines: CartLine[]
  view: View
  size: { w: number; h: number }
  fit: number
  active: string | null
  shops: boolean
  t: ReturnType<typeof useT>
}) {
  const z = view.k / fit
  const W = size.w
  const H = size.h
  const narrow = W < NARROW
  const S = (p: Pt): Pt => ({ x: (p.x - view.cx) * view.k + W / 2, y: (p.y - view.cy) * view.k + H / 2 })
  const grow = Math.sqrt(z)
  const rPlanet = 19 * fit * grow
  const rMoon = 6.5 * fit * grow
  const rOf = (slug: string) => (layout.planets.some((b) => b.slug === slug) ? rPlanet : rMoon)
  const screenOf = (poi: Poi): Pt => {
    const a = poi.anchor
    if (a.mode === 'world') return S(a)
    const c = S(layout.at.get(a.body)!)
    const r = rOf(a.body) + (a.surface ? 0 : 11)
    const o = polar((a.surface ? 35 : -145) - (a.i * 360) / a.count, r)
    return { x: c.x + o.x, y: c.y + o.y }
  }
  const endPt = (e: { poi: Poi | null; body: string | null; other?: string }): Pt | null => {
    if (e.poi) return screenOf(e.poi)
    const w = worldOf(layout, null, e.body, e.other)
    return w ? S(w) : null
  }

  // what the cart buys where: the chosen stops, and the other shops selling the same items
  const stopAt = new Map(route.mine.map((s) => [s.pos.place ?? '', s]))
  const sold = new Map<string, { name: string; price: number }[]>()
  for (const l of lines)
    for (const o of l.offers)
      if (o.system === sys.name && o.pos.place && !stopAt.has(o.pos.place))
        sold.set(o.pos.place, [...(sold.get(o.pos.place) ?? []), { name: l.name, price: o.price }])

  const shown = (p: Poi) => {
    if (stopAt.has(p.slug) || route.gates.some((g) => g.poi?.slug === p.slug)) return false
    if (p.gate) return true
    if (shops && sold.has(p.slug)) return true
    return p.kind !== 'outpost' || z >= 3
  }
  // outposts below, cities on top
  const pois = layout.pois.filter(shown).sort((a, b) => KIND_ORDER[b.kind] - KIND_ORDER[a.kind])
  const visibleStart = route.startEnd ? endPt(route.startEnd) : null
  const startBody = route.startEnd?.body ?? null

  // labels, most useful first, each where it does not cover another one
  type Label = {
    key: string
    x: number
    y: number
    text: string
    size: number
    cls: string
    display?: boolean
    anchors: ('r' | 'l' | 'b' | 't')[]
    r: number
  }
  const labels: Label[] = []
  const boxes: { x0: number; y0: number; x1: number; y1: number }[] = []
  const free = (b: (typeof boxes)[number]) =>
    b.x0 >= 2 && b.x1 <= W - 2 && b.y0 >= 2 && b.y1 <= H - 2 && !boxes.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0)
  type Placed = Label & { tx: number; ty: number; anchor: 'start' | 'end' | 'middle'; box: (typeof boxes)[number] }
  const placed: Placed[] = []
  const place = (l: Label, force = false) => {
    const w = textWidth(l.text, l.size, l.display) + 10
    const h = l.size + 4
    const at = (a: Label['anchors'][number]) => {
      const tx = a === 'r' ? l.x + l.r + 7 : a === 'l' ? l.x - l.r - 7 : l.x
      const ty = a === 'b' ? l.y + l.r + h - 1 : a === 't' ? l.y - l.r - 6 : l.y + l.size * 0.36
      const x0 = a === 'r' ? tx - 4 : a === 'l' ? tx - w + 4 : tx - w / 2
      return {
        tx,
        ty,
        anchor: a === 'r' ? ('start' as const) : a === 'l' ? ('end' as const) : ('middle' as const),
        box: { x0, y0: ty - l.size - 1, x1: x0 + w, y1: ty + 4 },
      }
    }
    const inside = (b: (typeof boxes)[number]) => b.x0 >= 2 && b.x1 <= W - 2 && b.y0 >= 2 && b.y1 <= H - 2
    const cands = l.anchors.map(at)
    const hit = cands.find((c) => free(c.box)) ?? (force ? (cands.find((c) => inside(c.box)) ?? cands[0]) : null)
    if (!hit) return
    boxes.push(hit.box)
    placed.push({ ...l, ...hit })
  }
  // buttons and markers block labels too (on a narrow frame the card opens at the bottom, so recentre moves
  // to the top left)
  boxes.push({ x0: W - 52, y0: 0, x1: W, y1: 92 }, narrow ? { x0: 0, y0: 0, x1: 132, y1: 54 } : { x0: W - 132, y0: H - 54, x1: W, y1: H })
  for (const e of route.ends) {
    const p = endPt(e)
    if (p) boxes.push({ x0: p.x - 13, y0: p.y - 13, x1: p.x + 13, y1: p.y + 13 })
  }
  const small = W < 480
  for (const s of route.mine) {
    const e = route.ends.find((x) => x.id === s.at)
    const p = e ? endPt(e) : null
    if (p)
      labels.push({
        key: `s-${s.at}`,
        ...p,
        r: 13,
        text: s.name,
        size: small ? 12 : 13,
        cls: `rmap-label is-stop${s.at === active ? ' is-on' : ''}`,
        anchors: ['r', 'l', 'b', 't'],
      })
  }
  for (const g of route.gates) {
    const p = endPt(g)
    if (p)
      labels.push({
        key: `g-${g.id}`,
        ...p,
        r: 9,
        text: g.out ? t('Saut vers {system}', { system: g.other }) : t('Arrivée de {system}', { system: g.other }),
        size: 12,
        cls: 'rmap-label is-gate',
        anchors: ['b', 't', 'r', 'l'],
      })
  }
  if (visibleStart && startBody)
    labels.push({
      key: 'start',
      ...visibleStart,
      r: rOf(startBody) + 5,
      text: t('Départ'),
      size: 11,
      cls: 'rmap-label is-start',
      anchors: ['t', 'r', 'l'],
    })
  for (const b of layout.planets) {
    const p = S(layout.at.get(b.slug)!)
    labels.push({
      key: `b-${b.slug}`,
      ...p,
      r: rPlanet,
      text: b.name,
      size: small ? 13 : 15,
      display: true,
      cls: 'rmap-label is-planet',
      anchors: ['b', 't', 'r', 'l'],
    })
  }
  const poiLabel = (p: Poi, min: number) => {
    if (z < min) return
    const q = screenOf(p)
    labels.push({ key: `p-${p.slug}`, ...q, r: 6, text: p.name, size: 11.5, cls: `rmap-label is-${p.kind}`, anchors: ['r', 'l', 'b', 't'] })
  }
  for (const p of pois) if (p.kind === 'city') poiLabel(p, 1.3)
  for (const p of pois) if (sold.has(p.slug) && shops && p.kind !== 'city') poiLabel(p, 1.8)
  for (const p of pois) if (p.kind === 'station' && !p.lp && !p.gate && !sold.has(p.slug)) poiLabel(p, 2)
  for (const p of pois) if (p.gate && !route.gates.some((g) => g.poi?.slug === p.slug)) poiLabel(p, 1.6)
  for (const b of layout.moons) {
    if (z < 1.8) continue
    const p = S(layout.at.get(b.slug)!)
    labels.push({
      key: `b-${b.slug}`,
      ...p,
      r: rMoon,
      text: b.name,
      size: 12,
      display: true,
      cls: 'rmap-label is-moon',
      anchors: ['b', 'r', 'l', 't'],
    })
  }
  for (const p of pois) if (p.kind === 'station' && p.lp && !sold.has(p.slug)) poiLabel(p, 2.6)
  for (const p of pois) if (p.kind === 'outpost' && !sold.has(p.slug)) poiLabel(p, 4.5)
  const lead = labels.findIndex((l) => l.key === `s-${active}`)
  if (lead > 0) labels.unshift(...labels.splice(lead, 1))
  labels.forEach((l) => place(l, l.key === `s-${active}`))

  // legs: gentle curves (so a return leg does not hide the way out), an arrow halfway
  const legPaths = route.legs
    .map(({ a, b }, i) => {
      const A0 = endPt(a)
      const B = endPt(b)
      if (!A0 || !B) return null
      // the start leaves from the edge of its world
      const cut = a.type === 'start' && a.body ? (rOf(a.body) + 5) / Math.max(1, Math.hypot(B.x - A0.x, B.y - A0.y)) : 0
      const A = cut < 0.9 ? { x: A0.x + (B.x - A0.x) * cut, y: A0.y + (B.y - A0.y) * cut } : A0
      const dx = B.x - A.x
      const dy = B.y - A.y
      const d = Math.hypot(dx, dy)
      if (d < 3) return null
      const bend = Math.min(40, d * 0.14)
      const C = { x: (A.x + B.x) / 2 - (dy / d) * bend, y: (A.y + B.y) / 2 + (dx / d) * bend }
      // midpoint and direction of the curve
      const M = { x: 0.25 * A.x + 0.5 * C.x + 0.25 * B.x, y: 0.25 * A.y + 0.5 * C.y + 0.25 * B.y }
      const ang = (Math.atan2(B.y - A.y, B.x - A.x) * 180) / Math.PI
      const hot = active !== null && (a.id === active || b.id === active)
      return {
        key: `${a.id}>${b.id}-${i}`,
        d: `M${A.x.toFixed(1)} ${A.y.toFixed(1)}Q${C.x.toFixed(1)} ${C.y.toFixed(1)} ${B.x.toFixed(1)} ${B.y.toFixed(1)}`,
        M,
        ang,
        hot,
        long: d > 46,
        jump: a.type === 'gate' || b.type === 'gate',
      }
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))

  return { z, W, H, narrow, S, grow, rPlanet, rMoon, rOf, screenOf, endPt, sold, pois, visibleStart, startBody, placed, legPaths }
}
