// draws a scene for both the page and the downloaded picture, so they match
// everything is in stage units; the caller scales the context to its pixels
import type { Entry } from './entries'
import { legendBox, legendText } from './frames'
import { rulerMetres, type Box, type Layout, type Measure } from './layout'
import { ACCENTS, BG_HORIZON, BG_IMAGE, type Scene, type SceneFrame } from './model'
import { paintJump } from './scenery'

export const FONT = "'Big Shoulders Display', Barlow, sans-serif"
// halo around every cut-out render, as a share of its longest side (lib/images/grade.ts)
export const HALO = 0.035

type G = CanvasRenderingContext2D

export interface SceneTexts {
  // « 12 vaisseaux · 4 constructeurs »
  stats: string
  // site name in the visitor's language, then « à l’échelle », « échelle adoucie »…
  brand: string
  scale: string
  metres: (n: number) => string
}

export interface DrawInput {
  scene: Scene
  layout: Layout
  entries: Map<string, Entry>
  // sharpest loaded image for `px` pixels wide, null until loaded
  sprite: (e: Entry, px: number) => CanvasImageSource | null
  // image background (the nebula), once loaded
  backdrop: CanvasImageSource | null
  texts: SceneTexts
  // pixels per stage unit, to request each sprite at the right size
  px: number
  // the page marks images still loading, the export does not
  placeholders: boolean
}

const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}

// same « random » stars on the page and in the export
function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function stars(g: G, W: number, H: number, n: number, alpha: number) {
  const r = seeded(20_26)
  for (let i = 0; i < n; i += 1) {
    const x = r() * W
    const y = r() * H
    const size = 0.6 + r() * r() * 2.2
    g.fillStyle = `rgba(${200 + Math.round(r() * 55)},${220 + Math.round(r() * 35)},255,${(0.25 + r() * 0.75) * alpha})`
    g.beginPath()
    g.arc(x, y, size, 0, Math.PI * 2)
    g.fill()
  }
}

function vignette(g: G, W: number, H: number, strength: number) {
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.6)
  v.addColorStop(0, 'rgba(0,0,0,0)')
  v.addColorStop(1, `rgba(0,0,0,${strength})`)
  g.fillStyle = v
  g.fillRect(0, 0, W, H)
}

// hangar floor horizon, as a fraction from the top
const HORIZON = 0.62

// drawn backgrounds are cached per size and colour, since dragging a ship repaints sixty times a second
const painted = new Map<string, HTMLCanvasElement>()
function background(g: G, i: DrawInput, accent: string) {
  const { W, H } = i.layout
  const bg = i.scene.bg
  if (bg === 'clear') return
  if (BG_IMAGE[bg]) return paintBackground(g, i, accent)
  const key = [bg, accent, W, H, Math.round(i.px * 1000)].join('|')
  let kept = painted.get(key)
  if (!kept) {
    kept = document.createElement('canvas')
    kept.width = Math.max(1, Math.round(W * i.px))
    kept.height = Math.max(1, Math.round(H * i.px))
    const kg = kept.getContext('2d')
    if (!kg) return paintBackground(g, i, accent)
    kg.scale(kept.width / W, kept.height / H)
    paintBackground(kg, i, accent)
    if (painted.size >= 3) painted.delete(painted.keys().next().value!)
    painted.set(key, kept)
  }
  g.drawImage(kept, 0, 0, W, H)
}

function paintBackground(g: G, i: DrawInput, accent: string) {
  const { W, H } = i.layout
  const bg = i.scene.bg
  if (bg === 'jump') return paintJump(g, W, H, accent)
  if (BG_IMAGE[bg]) {
    g.fillStyle = '#0b0a08'
    g.fillRect(0, 0, W, H)
    const img = i.backdrop
    if (img) {
      // cover the stage
      const iw = (img as HTMLImageElement).naturalWidth || (img as ImageBitmap).width
      const ih = (img as HTMLImageElement).naturalHeight || (img as ImageBitmap).height
      const s = Math.max(W / iw, H / ih)
      const anchor = BG_HORIZON[bg] ?? 0.5
      g.drawImage(img, (W - iw * s) / 2, (H - ih * s) * anchor, iw * s, ih * s)
      if (bg === 'nebula') {
        g.fillStyle = 'rgba(4,8,14,0.28)'
        g.fillRect(0, 0, W, H)
      }
    } else stars(g, W, H, 160, 0.7)
    vignette(g, W, H, bg === 'nebula' ? 0.5 : 0.38)
    return
  }
  if (bg === 'void') {
    const v = g.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.42, Math.hypot(W, H) * 0.62)
    v.addColorStop(0, '#12233a')
    v.addColorStop(0.55, '#0a1424')
    v.addColorStop(1, '#04070d')
    g.fillStyle = v
    g.fillRect(0, 0, W, H)
    const glow = g.createRadialGradient(W * 0.82, H * 0.1, 0, W * 0.82, H * 0.1, W * 0.5)
    glow.addColorStop(0, hexA(accent, 0.13))
    glow.addColorStop(1, hexA(accent, 0))
    g.fillStyle = glow
    g.fillRect(0, 0, W, H)
    stars(g, W, H, Math.round((W * H) / 9000), 1)
    return
  }
  if (bg === 'hangar') {
    const wall = g.createLinearGradient(0, 0, 0, H * HORIZON)
    wall.addColorStop(0, '#0b1018')
    wall.addColorStop(1, '#1b2634')
    g.fillStyle = wall
    g.fillRect(0, 0, W, H * HORIZON)
    const floor = g.createLinearGradient(0, H * HORIZON, 0, H)
    floor.addColorStop(0, '#263445')
    floor.addColorStop(0.5, '#141c27')
    floor.addColorStop(1, '#090d13')
    g.fillStyle = floor
    g.fillRect(0, H * HORIZON, W, H * (1 - HORIZON))
    // floor lines, closer together towards the horizon
    g.strokeStyle = 'rgba(190,215,235,0.06)'
    g.lineWidth = 1.5
    for (let n = 1; n <= 7; n += 1) {
      const y = H * HORIZON + H * (1 - HORIZON) * (n / 7) ** 2
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(W, y)
      g.stroke()
    }
    for (let n = -8; n <= 8; n += 1) {
      g.beginPath()
      g.moveTo(W / 2 + n * W * 0.035, H * HORIZON)
      g.lineTo(W / 2 + n * W * 0.16, H)
      g.stroke()
    }
    // hangar light and its edge on the horizon
    const light = g.createRadialGradient(W / 2, H * HORIZON, 0, W / 2, H * HORIZON, W * 0.6)
    light.addColorStop(0, hexA(accent, 0.16))
    light.addColorStop(1, hexA(accent, 0))
    g.fillStyle = light
    g.fillRect(0, 0, W, H)
    g.fillStyle = hexA(accent, 0.35)
    g.fillRect(0, H * HORIZON - 1, W, 2)
    vignette(g, W, H, 0.45)
    return
  }
  if (bg === 'blueprint') {
    const v = g.createLinearGradient(0, 0, W, H)
    v.addColorStop(0, '#0b2a4b')
    v.addColorStop(1, '#071a31')
    g.fillStyle = v
    g.fillRect(0, 0, W, H)
    const step = 50
    for (let x = step, n = 1; x < W; x += step, n += 1) {
      g.fillStyle = n % 5 ? 'rgba(170,215,255,0.07)' : 'rgba(170,215,255,0.16)'
      g.fillRect(x, 0, 1, H)
    }
    for (let y = step, n = 1; y < H; y += step, n += 1) {
      g.fillStyle = n % 5 ? 'rgba(170,215,255,0.07)' : 'rgba(170,215,255,0.16)'
      g.fillRect(0, y, W, 1)
    }
    vignette(g, W, H, 0.35)
    return
  }
  // carbon, near black with a faint weave
  g.fillStyle = '#0a0c10'
  g.fillRect(0, 0, W, H)
  g.strokeStyle = 'rgba(255,255,255,0.022)'
  g.lineWidth = 2
  for (let d = -H; d < W; d += 14) {
    g.beginPath()
    g.moveTo(d, 0)
    g.lineTo(d + H, H)
    g.stroke()
  }
  const glow = g.createRadialGradient(W / 2, H * 0.5, 0, W / 2, H * 0.5, W * 0.6)
  glow.addColorStop(0, hexA(accent, 0.07))
  glow.addColorStop(1, hexA(accent, 0))
  g.fillStyle = glow
  g.fillRect(0, 0, W, H)
  vignette(g, W, H, 0.5)
}

// corner marks, like a targeting display
function corners(g: G, W: number, H: number, u: number, accent: string) {
  const m = 24 * u
  const l = 34 * u
  g.strokeStyle = hexA(accent, 0.55)
  g.lineWidth = 2 * u
  g.beginPath()
  for (const [x, y, dx, dy] of [
    [m, m, 1, 1],
    [W - m, m, -1, 1],
    [m, H - m, 1, -1],
    [W - m, H - m, -1, -1],
  ]) {
    g.moveTo(x + dx * l, y)
    g.lineTo(x, y)
    g.lineTo(x, y + dy * l)
  }
  g.stroke()
}

// a dark edge under the letters keeps text readable on any background
function label(g: G, text: string, x: number, y: number, px: number, weight: number, color: string, edge = true) {
  g.font = `${weight} ${px}px ${FONT}`
  if (edge) {
    g.lineJoin = 'round'
    g.lineWidth = Math.max(2, px * 0.18)
    g.strokeStyle = 'rgba(3,6,11,0.72)'
    g.strokeText(text, x, y)
  }
  g.fillStyle = color
  g.fillText(text, x, y)
}

function drawShip(g: G, e: Entry, b: Box, img: CanvasImageSource) {
  // unrotated size; with the nose up, the render is as wide as the box is high
  const w = e.rot ? b.h : b.w
  const h = e.rot ? b.w : b.h
  const pad = HALO * Math.max(w, h)
  g.save()
  g.translate(b.x + b.w / 2, b.y + b.h / 2)
  if (e.rot) g.rotate(Math.PI / 2)
  if (e.flip) g.scale(e.rot ? 1 : -1, e.rot ? -1 : 1)
  g.drawImage(img, -w / 2 - pad, -h / 2 - pad, w + 2 * pad, h + 2 * pad)
  g.restore()
}

const grounded = (e: Entry) => e.view !== 'top' && e.view !== 'bottom'

function frameShape(g: G, f: SceneFrame) {
  g.beginPath()
  if (f.shape === 'round') g.ellipse(f.x + f.w / 2, f.y + f.h / 2, f.w / 2, f.h / 2, 0, 0, Math.PI * 2)
  else g.roundRect(f.x, f.y, f.w, f.h, Math.min(18, f.w / 8, f.h / 8))
}

// faint fill, with the line broken under the caption like a fieldset
export const frameCaption = (f: SceneFrame) => f.label.trim().toUpperCase()
function drawFrame(g: G, f: SceneFrame, color: string, u: number) {
  frameShape(g, f)
  g.fillStyle = hexA(color, 0.07)
  g.fill()
  const text = frameCaption(f)
  g.font = `700 ${f.size}px ${FONT}`
  const leg = text ? legendBox(f, g.measureText(text).width) : null
  g.save()
  if (leg) {
    // clip out the caption's box
    g.beginPath()
    g.rect(f.x - 1e4, f.y - 1e4, f.w + 2e4, f.h + 2e4)
    g.rect(leg.x, leg.y, leg.w, leg.h)
    g.clip('evenodd')
  }
  frameShape(g, f)
  g.strokeStyle = hexA(color, 0.85)
  g.lineWidth = 2.5 * u
  if (f.dashed) g.setLineDash([14 * u, 9 * u])
  g.stroke()
  g.restore()
  if (leg) {
    const at = legendText(f, leg)
    g.textAlign = 'left'
    label(g, text, at.x, at.y, f.size, 700, color)
  }
}

export function drawScene(g: G, i: DrawInput) {
  const { scene, layout } = i
  const { W, H, u } = layout
  const accent = ACCENTS[scene.accent]
  g.clearRect(0, 0, W, H)
  background(g, i, accent)
  if (scene.bg !== 'clear') corners(g, W, H, u, accent)
  g.textBaseline = 'alphabetic'

  // frames under everything else
  for (const f of scene.frames) drawFrame(g, f, f.color ? ACCENTS[f.color] : accent, u)

  const pad = 56 * u
  let ty = pad
  if (scene.title) {
    g.textAlign = 'left'
    g.fillStyle = accent
    g.fillRect(pad, ty + 6 * u, 5 * u, 52 * u)
    label(g, scene.title.toUpperCase(), pad + 20 * u, ty + 52 * u, 60 * u, 700, '#ece6d8')
    ty += 74 * u
  }
  if (scene.subtitle) {
    g.textAlign = 'left'
    label(g, scene.subtitle, pad + (scene.title ? 20 * u : 0), ty + 24 * u, 26 * u, 600, hexA(accent, 0.95))
  }

  // group titles
  for (const h of layout.headers) {
    g.textAlign = 'left'
    const text = h.text.toUpperCase()
    label(g, text, h.x, h.y + layout.font.header, layout.font.header, 700, accent)
    const tw = g.measureText(text).width
    g.fillStyle = hexA(accent, 0.3)
    if (h.w - tw > 30 * u) g.fillRect(h.x + tw + 12 * u, h.y + layout.font.header * 0.66, h.w - tw - 12 * u, 1.5 * u)
  }

  // ships, then all captions on top
  for (const p of layout.ships) {
    const e = i.entries.get(p.id)
    if (!e) continue
    if (scene.bg === 'hangar' && grounded(e)) {
      // floor shadow
      const s = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      s.addColorStop(0, 'rgba(0,0,0,0.5)')
      s.addColorStop(1, 'rgba(0,0,0,0)')
      g.save()
      g.translate(p.box.x + p.box.w / 2, p.box.y + p.box.h)
      g.scale(p.box.w * 0.52, Math.max(6 * u, p.box.w * 0.045))
      g.fillStyle = s
      g.beginPath()
      g.arc(0, 0, 1, 0, Math.PI * 2)
      g.fill()
      g.restore()
    }
    const img = i.sprite(e, Math.max(p.box.w, p.box.h) * i.px)
    if (img) drawShip(g, e, p.box, img)
    else if (i.placeholders) {
      g.strokeStyle = hexA(accent, 0.25)
      g.lineWidth = 1.5 * u
      g.setLineDash([6 * u, 6 * u])
      g.strokeRect(p.box.x, p.box.y, p.box.w, p.box.h)
      g.setLineDash([])
    }
  }
  g.textAlign = 'center'
  for (const p of layout.ships) {
    if (!p.label) continue
    const f = layout.font
    label(g, p.label.name, p.label.cx, p.label.y + f.name, f.name, 700, '#ece6d8')
    if (p.label.sub) label(g, p.label.sub, p.label.cx, p.label.y + f.name * 1.3 + f.sub, f.sub, 500, hexA(accent, 0.95))
  }

  // texts placed by hand
  g.textAlign = 'left'
  for (const t of scene.texts) if (t.text) label(g, t.text, t.x, t.y + t.size, t.size, 700, '#ece6d8')

  // foot with fleet figures, ruler and site name
  const fy = H - pad + 4 * u
  g.textAlign = 'left'
  if (scene.stats && i.texts.stats) label(g, i.texts.stats, pad, fy, 21 * u, 600, 'rgba(236,230,216,0.92)')
  g.textAlign = 'right'
  label(g, i.texts.brand, W - pad, fy - 20 * u, 22 * u, 700, 'rgba(236,230,216,0.92)')
  label(g, `citadelsc.com · ${i.texts.scale}`, W - pad, fy, 16 * u, 500, 'rgba(179,172,156,0.92)')
  const metres = scene.ruler && scene.scale === 'true' && !layout.perspective ? rulerMetres(layout.k, W) : 0
  if (metres) {
    const len = metres * layout.k
    g.font = `600 ${21 * u}px ${FONT}`
    const statsW = scene.stats && i.texts.stats ? g.measureText(i.texts.stats).width : 0
    g.font = `700 ${22 * u}px ${FONT}`
    const brandW = g.measureText(i.texts.brand).width
    // centred when there is room between the figures and the site name
    const left = pad + statsW + 40 * u
    const right = W - pad - Math.max(brandW, 220 * u) - 40 * u
    if (right - left >= len) {
      const x = Math.max(left, Math.min(right - len, (W - len) / 2))
      const y = fy - 4 * u
      g.strokeStyle = 'rgba(236,230,216,0.9)'
      g.lineWidth = 2 * u
      g.beginPath()
      g.moveTo(x, y - 7 * u)
      g.lineTo(x, y)
      g.lineTo(x + len, y)
      g.lineTo(x + len, y - 7 * u)
      g.stroke()
      g.textAlign = 'center'
      label(g, i.texts.metres(metres), x + len / 2, y - 8 * u, 17 * u, 600, 'rgba(236,230,216,0.92)')
    }
  }
}

// editing overlay with selection boxes and snap guides
export function drawOverlay(
  g: G,
  layout: Layout,
  o: { selected: Box[]; hover: Box | null; guides: { x?: number; y?: number }[]; marquee: Box | null; accent: string },
) {
  const { W, H, u } = layout
  if (o.hover) {
    g.strokeStyle = 'rgba(255,255,255,0.45)'
    g.lineWidth = 1.5 * u
    g.strokeRect(o.hover.x - 4 * u, o.hover.y - 4 * u, o.hover.w + 8 * u, o.hover.h + 8 * u)
  }
  g.strokeStyle = o.accent
  g.lineWidth = 2.5 * u
  for (const b of o.selected) {
    g.strokeRect(b.x - 5 * u, b.y - 5 * u, b.w + 10 * u, b.h + 10 * u)
    g.fillStyle = o.accent
    for (const [x, y] of [
      [b.x - 5 * u, b.y - 5 * u],
      [b.x + b.w + 5 * u, b.y - 5 * u],
      [b.x - 5 * u, b.y + b.h + 5 * u],
      [b.x + b.w + 5 * u, b.y + b.h + 5 * u],
    ])
      g.fillRect(x - 4 * u, y - 4 * u, 8 * u, 8 * u)
  }
  g.strokeStyle = '#ff5fa8'
  g.lineWidth = 1.5 * u
  g.setLineDash([8 * u, 6 * u])
  for (const l of o.guides) {
    g.beginPath()
    if (l.x !== undefined) {
      g.moveTo(l.x, 0)
      g.lineTo(l.x, H)
    } else if (l.y !== undefined) {
      g.moveTo(0, l.y)
      g.lineTo(W, l.y)
    }
    g.stroke()
  }
  g.setLineDash([])
  if (o.marquee) {
    g.fillStyle = hexA('#f2c230', 0.12)
    g.strokeStyle = hexA('#f2c230', 0.8)
    g.lineWidth = 1.5 * u
    g.fillRect(o.marquee.x, o.marquee.y, o.marquee.w, o.marquee.h)
    g.strokeRect(o.marquee.x, o.marquee.y, o.marquee.w, o.marquee.h)
  }
}

// measures display-font text on a browser canvas
export function canvasMeasure(): Measure {
  const g = document.createElement('canvas').getContext('2d')!
  const cache = new Map<string, number>()
  return (text, px, weight) => {
    const key = `${weight}|${text}`
    let w = cache.get(key)
    if (w === undefined) {
      g.font = `${weight} 100px ${FONT}`
      w = g.measureText(text).width / 100
      if (cache.size > 4000) cache.clear()
      cache.set(key, w)
    }
    return w * px
  }
}
