'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useT } from '@/i18n/client'
import { LAYERS, MARKER_STYLE, ROUTE_STYLE, type Layer, type Level, type Marker, type ZoneGrid } from '@/lib/contested/style'

// cells per floor
const FLOOR = 4
// room heights: dim, bright, brightest (platform pads)
const SLAB = [0, 0.9, 1.6, 2.6]

interface Tile {
  x: number
  y: number
  z0: number
  z1: number
  top: string
  side: string
}

function levelAt(levels: Level[], fx: number, fy: number) {
  return levels.find((l) => fx >= l.x0 && fx <= l.x1 && fy >= l.y0 && fy <= l.y1)
}

// `fill`: as tall as the box the page gives it (the dashboard), rather than in proportion to its width
export function Zone3D({ grid, levels, markers, label, fill }: { grid: ZoneGrid; levels: Level[]; markers: Marker[]; label?: string; fill?: boolean }) {
  const t = useT()
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ w: 800, h: 520 })
  const [view, setView] = useState({ yaw: -0.55, pitch: 0.82, zoom: 1 })
  const [layers, setLayers] = useState<Record<Layer, boolean>>(() => Object.fromEntries(LAYERS.map((l) => [l.id, !l.off])) as Record<Layer, boolean>)
  const [routesOn, setRoutesOn] = useState(true)
  const [picked, setPicked] = useState<Marker | null>(null)
  const [hover, setHover] = useState<Marker | null>(null)
  const drag = useRef<{
    x: number
    y: number
    yaw: number
    pitch: number
    moved: boolean
  } | null>(null)
  const hits = useRef<{ m: Marker; x: number; y: number }[]>([])

  // grid cell <-> map fraction
  const toFrac = (x: number, y: number) => ({
    fx: grid.left + (x + 0.5) / grid.sx,
    fy: grid.top + (y + 0.5) / grid.sy,
  })
  const toCell = (fx: number, fy: number) => ({
    x: (fx - grid.left) * grid.sx - 0.5,
    y: (fy - grid.top) * grid.sy - 0.5,
  })

  const { tiles, routes, heightAt } = useMemo(() => {
    const height = new Map<string, number>()
    const tiles: Tile[] = grid.floor.map(([x, y, h]) => {
      const { fx, fy } = toFrac(x, y)
      const lvl = levelAt(levels, fx, fy)
      const z0 = (lvl?.z ?? 0) * FLOOR
      const z1 = z0 + SLAB[h]
      height.set(`${x},${y}`, z1)
      const lift = lvl ? 18 : 0
      return {
        x,
        y,
        z0: lvl ? z0 - 0.4 : 0,
        z1,
        top:
          h === 3
            ? `hsl(${192 - lift} 78% ${52 + lift / 3}%)`
            : h === 2
              ? `hsl(${196 - lift} 70% ${40 + lift / 3}%)`
              : `hsl(${200 - lift} 60% ${27 + lift / 3}%)`,
        side: h >= 2 ? `hsl(${198 - lift} 65% ${h === 3 ? 26 : 20}%)` : `hsl(${205 - lift} 55% 14%)`,
      }
    })
    const routes = grid.routes.map(([x, y, t]) => {
      const { fx, fy } = toFrac(x, y)
      const lvl = levelAt(levels, fx, fy)
      return {
        x,
        y,
        z: height.get(`${x},${y}`) ?? (lvl?.z ?? 0) * FLOOR + SLAB[1],
        color: ROUTE_STYLE[t]?.color ?? '#fff',
      }
    })
    const heightAt = (x: number, y: number, fx: number, fy: number) => {
      const best = height.get(`${Math.round(x)},${Math.round(y)}`)
      return best ?? (levelAt(levels, fx, fy)?.z ?? 0) * FLOOR + SLAB[1]
    }
    return { tiles, routes, heightAt }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the grid of a zone never changes once mounted
  }, [grid, levels])

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width)
      setSize({ w, h: Math.round(fill ? e.contentRect.height : Math.min(620, Math.max(380, w * 0.62))) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [fill])

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = size.w * dpr
    c.height = size.h * dpr
    const ctx = c.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, size.w, size.h)

    const { yaw, pitch, zoom } = view
    const cos = Math.cos(yaw)
    const sin = Math.sin(yaw)
    const sp = Math.sin(pitch)
    const cp = Math.cos(pitch)
    const ox = grid.cols / 2
    const oy = grid.rows / 2
    const project = (x: number, y: number, z: number) => {
      const X = x - ox
      const Y = y - oy
      const rx = X * cos - Y * sin
      const ry = X * sin + Y * cos
      return { u: rx, v: ry * sp - z * cp, d: ry * cp + z * sp }
    }
    // frame the rooms and marker heads at any angle
    let u0 = Infinity
    let u1 = -Infinity
    let v0 = Infinity
    let v1 = -Infinity
    const grow = (x: number, y: number, z: number) => {
      const q = project(x, y, z)
      u0 = Math.min(u0, q.u)
      u1 = Math.max(u1, q.u)
      v0 = Math.min(v0, q.v)
      v1 = Math.max(v1, q.v)
    }
    for (const t of tiles) grow(t.x + 0.5, t.y + 0.5, t.z1 + (t.z1 > SLAB[3] ? 3.2 : 0))
    const pad = 46
    const s = Math.min((size.w - pad * 2) / Math.max(1, u1 - u0), (size.h - pad * 2) / Math.max(1, v1 - v0)) * zoom
    const cx = size.w / 2 - ((u0 + u1) / 2) * s
    const cy = size.h / 2 - ((v0 + v1) / 2) * s + 8
    const P = (x: number, y: number, z: number) => {
      const q = project(x, y, z)
      return { sx: cx + q.u * s, sy: cy + q.v * s, d: q.d }
    }

    // painter's order, far first
    const order = tiles.map((t) => ({ t, d: P(t.x + 0.5, t.y + 0.5, t.z1).d })).sort((a, b) => a.d - b.d)
    const has = new Map(tiles.map((t) => [`${t.x},${t.y}`, t.z1]))
    // which cell edges face the camera
    type Edge = {
      dx: number
      dy: number
      a: [number, number]
      b: [number, number]
    }
    const all: Edge[] = [
      { dx: 0, dy: -1, a: [0, 0], b: [1, 0] },
      { dx: 1, dy: 0, a: [1, 0], b: [1, 1] },
      { dx: 0, dy: 1, a: [1, 1], b: [0, 1] },
      { dx: -1, dy: 0, a: [0, 1], b: [0, 0] },
    ]
    const edges = all.filter((e) => e.dx * sin + e.dy * cos > 0)

    const quad = (pts: { sx: number; sy: number }[], fill: string) => {
      ctx.beginPath()
      ctx.moveTo(pts[0].sx, pts[0].sy)
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy)
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
    }

    for (const { t } of order) {
      for (const e of edges) {
        const n = has.get(`${t.x + e.dx},${t.y + e.dy}`)
        if (n !== undefined && n >= t.z1) continue
        const bottom = n !== undefined ? Math.max(t.z0, n) : t.z0
        quad(
          [
            P(t.x + e.a[0], t.y + e.a[1], t.z1),
            P(t.x + e.b[0], t.y + e.b[1], t.z1),
            P(t.x + e.b[0], t.y + e.b[1], bottom),
            P(t.x + e.a[0], t.y + e.a[1], bottom),
          ],
          t.side,
        )
      }
      quad([P(t.x, t.y, t.z1), P(t.x + 1, t.y, t.z1), P(t.x + 1, t.y + 1, t.z1), P(t.x, t.y + 1, t.z1)], t.top)
    }

    if (routesOn) {
      ctx.save()
      ctx.shadowBlur = 8 * zoom
      for (const r of routes) {
        ctx.shadowColor = r.color
        const z = r.z + 0.08
        quad([P(r.x + 0.12, r.y + 0.12, z), P(r.x + 0.88, r.y + 0.12, z), P(r.x + 0.88, r.y + 0.88, z), P(r.x + 0.12, r.y + 0.88, z)], r.color)
      }
      ctx.restore()
    }

    // markers get a stem from the floor and a round head
    const shown = markers
      .filter((m) => layers[MARKER_STYLE[m.kind].layer])
      .map((m) => {
        const c2 = toCell(m.x, m.y)
        const base = heightAt(c2.x, c2.y, m.x, m.y)
        const foot = P(c2.x + 0.5, c2.y + 0.5, base)
        const head = P(c2.x + 0.5, c2.y + 0.5, base + (m.kind === 'area' ? 6 : 3.2))
        return { m, foot, head }
      })
      .sort((a, b) => a.head.d - b.head.d)
    hits.current = []
    const r = Math.max(7, Math.min(13, 5 + s * 2.2))
    for (const { m, foot, head } of shown) {
      const st = MARKER_STYLE[m.kind]
      if (m.kind === 'area') {
        ctx.font = `600 ${Math.round(r * 1.05)}px system-ui, sans-serif`
        ctx.textAlign = 'center'
        ctx.fillStyle = 'rgba(226, 232, 240, 0.85)'
        ctx.strokeStyle = 'rgba(5, 7, 12, 0.9)'
        ctx.lineWidth = 4
        ctx.strokeText(t(m.label).toUpperCase(), head.sx, head.sy)
        ctx.fillText(t(m.label).toUpperCase(), head.sx, head.sy)
        continue
      }
      ctx.strokeStyle = st.color
      ctx.globalAlpha = 0.7
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(foot.sx, foot.sy)
      ctx.lineTo(head.sx, head.sy)
      ctx.stroke()
      ctx.globalAlpha = 1
      const active = picked === m || hover === m
      ctx.beginPath()
      ctx.arc(head.sx, head.sy, active ? r * 1.25 : r, 0, Math.PI * 2)
      ctx.fillStyle = '#05070c'
      ctx.fill()
      ctx.lineWidth = active ? 3 : 2
      ctx.strokeStyle = st.color
      ctx.stroke()
      ctx.fillStyle = st.color
      ctx.font = `700 ${Math.round(r * 1.05)}px system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const glyph = m.kind === 'board' ? (m.label.match(/\d/g)?.join('') ?? '◆') : st.glyph
      ctx.fillText(glyph.length > 2 ? '◆' : glyph, head.sx, head.sy + 0.5)
      // plan place names always show, except on narrow screens where they would overlap
      if (m.kind === 'board' || m.kind === 'access' || (st.named && size.w >= 560) || active) {
        ctx.font = `600 ${Math.round(r * 0.95)}px system-ui, sans-serif`
        ctx.textBaseline = 'alphabetic'
        ctx.lineWidth = 4
        ctx.strokeStyle = 'rgba(5, 7, 12, 0.9)'
        ctx.strokeText(t(m.label), head.sx, head.sy - r - 6)
        ctx.fillStyle = '#f1f5f9'
        ctx.fillText(t(m.label), head.sx, head.sy - r - 6)
      }
      hits.current.push({ m, x: head.sx, y: head.sy })
    }
    ctx.textBaseline = 'alphabetic'
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the grid and its helpers never change once mounted; `t` is a new function each render
  }, [size, view, layers, routesOn, picked, hover, tiles, routes, markers])

  const hitAt = (e: React.PointerEvent) => {
    const rect = canvas.current!.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    let best: Marker | null = null
    let dist = 18 * 18
    for (const h of hits.current) {
      const d = (h.x - x) ** 2 + (h.y - y) ** 2
      if (d < dist) {
        dist = d
        best = h.m
      }
    }
    return best
  }

  const onDown = (e: React.PointerEvent) => {
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      yaw: view.yaw,
      pitch: view.pitch,
      moved: false,
    }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) {
      setHover(hitAt(e))
      return
    }
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true
    setView((v) => ({
      ...v,
      yaw: d.yaw + dx * 0.008,
      pitch: Math.max(0.35, Math.min(Math.PI / 2, d.pitch + dy * 0.006)),
    }))
  }
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (d && !d.moved) setPicked(hitAt(e))
  }
  const zoomBy = (f: number) => setView((v) => ({ ...v, zoom: Math.max(0.6, Math.min(3, v.zoom * f)) }))

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    // wheel zoom without scrolling the page
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      setView((v) => ({
        ...v,
        zoom: Math.max(0.6, Math.min(3, v.zoom * (e.deltaY < 0 ? 1.1 : 0.9))),
      }))
    }
    c.addEventListener('wheel', onWheel, { passive: false })
    return () => c.removeEventListener('wheel', onWheel)
  }, [])

  const legend = [...new Set(markers.map((m) => m.kind))].filter((k) => k !== 'area')

  return (
    <div className="z3d">
      <div className="z3d-bar">
        <div className="chips">
          <button type="button" className="chip" onClick={() => setView({ yaw: -0.55, pitch: 0.82, zoom: 1 })}>
            {t('Vue 3D')}
          </button>
          <button type="button" className="chip" onClick={() => setView((v) => ({ ...v, yaw: 0, pitch: Math.PI / 2 }))}>
            {t('Vue de dessus')}
          </button>
          <button type="button" className="chip" onClick={() => zoomBy(1.25)} aria-label={t('Zoomer')}>
            +
          </button>
          <button type="button" className="chip" onClick={() => zoomBy(0.8)} aria-label={t('Dézoomer')}>
            −
          </button>
        </div>
        <div className="chips">
          {grid.routes.length ? (
            <button type="button" className={`chip${routesOn ? ' chip--cyan' : ''}`} onClick={() => setRoutesOn((x) => !x)}>
              {t('Parcours')}
            </button>
          ) : null}
          {LAYERS.filter((l) => markers.some((m) => MARKER_STYLE[m.kind].layer === l.id)).map((l) => (
            <button
              key={l.id}
              type="button"
              className={`chip${layers[l.id] ? ' chip--cyan' : ''}`}
              onClick={() => setLayers((x) => ({ ...x, [l.id]: !x[l.id] }))}
            >
              {t(l.label)}
            </button>
          ))}
        </div>
      </div>
      <div ref={wrap} className="z3d-stage">
        <canvas
          ref={canvas}
          style={{
            width: size.w,
            height: size.h,
            cursor: hover ? 'pointer' : drag.current ? 'grabbing' : 'grab',
          }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label={label ?? t('Plan 3D de la zone : glisser pour tourner, molette pour zoomer')}
        />
        {levels.length ? (
          <ul className="z3d-levels">
            {levels.map((l) => (
              <li key={l.name}>
                <b>+{l.z}</b> {t(l.name)}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {picked ? (
        <div className="z3d-picked" style={{ '--mk': MARKER_STYLE[picked.kind].color }}>
          <span className="z3d-dot" />
          <div>
            <b>{t(picked.label)}</b>
            <span>{t(MARKER_STYLE[picked.kind].label)}</span>
            {picked.note ? <p>{t(picked.note)}</p> : null}
          </div>
          <button type="button" className="chip" onClick={() => setPicked(null)}>
            {t('Fermer')}
          </button>
        </div>
      ) : null}
      <div className="z3d-legend">
        {Object.entries(ROUTE_STYLE)
          .filter(([k]) => grid.routes.some((r) => r[2] === k))
          .map(([k, v]) => (
            <span key={k}>
              <i className="z3d-line" style={{ background: v.color }} /> {t(v.label)}
            </span>
          ))}
        {legend.map((k) => (
          <span key={k}>
            <i
              className="z3d-pin"
              style={{
                borderColor: MARKER_STYLE[k].color,
                color: MARKER_STYLE[k].color,
              }}
            >
              {k === 'board' ? '◆' : MARKER_STYLE[k].glyph}
            </i>{' '}
            {t(MARKER_STYLE[k].label)}
          </span>
        ))}
      </div>
    </div>
  )
}
