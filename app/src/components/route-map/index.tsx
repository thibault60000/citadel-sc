'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { CartLine, MapSystem } from '@/lib/cart/types'
import type { Pos } from '@/lib/play/types'
import { GLYPH } from '@/lib/starmap/needs'
import { moonOrbit } from '@/lib/starmap/sketch'
import { nb } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import { StarGradient, WorldDisc } from '../sketch-parts'
import { Card } from './card'
import { systemLayout, routeIn, worldOf } from './layout'
import { Legend, SystemTabs } from './legend'
import { usePanZoom } from './pan-zoom'
import { sceneOf } from './scene'
import { NARROW, type Hit, type Pt, type RouteStop, type View } from './types'
import '@/styles/route-map.css'
import '@/styles/cards.css'

// the shopping run on the flat star map sketch (same rings, worlds and colours, from above): numbered stops in order,
// the places around them, zoom and pan by mouse, touch or buttons; names show once the zoom leaves them room

export function RouteMap({
  systems,
  stops,
  start,
  lines,
  active,
  focus,
  onSelect,
}: {
  systems: MapSystem[]
  stops: RouteStop[]
  start: { pos: Pos; label: string }
  lines: CartLine[]
  active: string | null
  // bumped when a stop is clicked in the list, so the map goes to it
  focus: number
  onSelect: (at: string, list: boolean) => void
}) {
  const t = useT()
  // systems the run goes through, the start's first
  const involved = useMemo(() => {
    const names = [start.pos.system, ...stops.map((s) => s.pos.system)].filter((n, i, a) => a.indexOf(n) === i)
    return names.map((n) => systems.find((s) => s.name === n)).filter((s): s is MapSystem => Boolean(s))
  }, [systems, stops, start.pos.system])
  const [sysName, setSysName] = useState<string | null>(null)
  const sys = involved.find((s) => s.name === sysName) ?? involved[0]
  const [sel, setSel] = useState<Hit | null>(null)
  const [hover, setHover] = useState<Hit | null>(null)
  const [shops, setShops] = useState(true)
  const [fuel, setFuel] = useState(false)

  const layout = useMemo(() => systemLayout(sys), [sys])
  const route = useMemo(() => routeIn(sys, stops, start, layout), [stops, sys, start, layout])

  const pick = (h: Hit | null) => {
    if (!h) return setSel(null)
    setSel(sel && sel.type === h.type && sel.id === h.id ? null : h)
    if (h.type === 'stop') onSelect(h.id, false)
  }
  const { stage, size, fit, view, goal, animate, clamp, zoomAt, down, move, up } = usePanZoom(layout.bound, pick, (h) => {
    if (h?.type !== hover?.type || h?.id !== hover?.id) setHover(h)
  })

  // frame holding this system's whole run
  const framed = (): View => {
    const pts = [...route.ends, ...route.gates, ...(route.startEnd ? [route.startEnd] : [])]
      .map((e) => worldOf(layout, e.poi, e.body, e.other))
      .filter((p): p is Pt => Boolean(p))
    if (!pts.length) return { cx: 0, cy: 0, k: fit }
    const xs = pts.map((p) => p.x)
    const ys = pts.map((p) => p.y)
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const pad = Math.min(size.w, size.h) < 420 ? 44 : 90
    const k = Math.min((size.w - pad * 2) / Math.max(1, x1 - x0), (size.h - pad * 2) / Math.max(1, y1 - y0))
    return clamp({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, k: Math.max(fit, Math.min(fit * 3.5, k)) })
  }

  // back on the run for a new system, run or frame size
  const routeKey = `${sys?.name}|${stops.map((s) => s.at).join(',')}|${size.w}x${size.h}`
  useEffect(() => {
    animate(framed(), true)
    setSel(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on a new route key; animate and framed are new each render
  }, [routeKey])

  // a stop clicked in the list: go to its system, then to the stop, a little closer
  const pendingFocus = useRef<string | null>(null)
  useEffect(() => {
    if (!focus || !active) return
    const s = stops.find((x) => x.at === active)
    if (!s) return
    if (s.pos.system !== sys?.name) {
      pendingFocus.current = active
      setSysName(s.pos.system)
      return
    }
    goTo(active)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on a click in the list, which bumps focus
  }, [focus])
  useEffect(() => {
    if (pendingFocus.current && pendingFocus.current === active) {
      const at = pendingFocus.current
      pendingFocus.current = null
      goTo(at)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once the system asked for is drawn
  }, [routeKey])
  const goTo = (at: string) => {
    const e = route.ends.find((x) => x.id === at)
    const p = e ? worldOf(layout, e.poi, e.body) : null
    if (!p) return
    const k = Math.max(goal.current.k, fit * 2.6)
    // on a narrow frame the card covers the bottom: the stop goes in the upper part
    animate({ cx: p.x, cy: p.y + (size.w < NARROW ? (size.h * 0.22) / k : 0), k })
    setSel({ type: 'stop', id: at })
    const r = stage.current?.getBoundingClientRect()
    if (r && (r.bottom < 60 || r.top > window.innerHeight - 60)) stage.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  if (!sys) return null

  const { z, W, H, narrow, S, grow, rPlanet, rMoon, rOf, screenOf, endPt, sold, pois, visibleStart, startBody, placed, legPaths } = sceneOf({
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
  })

  const card = cardFor(sel ?? hover)

  function cardFor(h: Hit | null) {
    if (!h) return null
    if (h.type === 'stop') {
      const s = route.mine.find((x) => x.at === h.id)
      const e = route.ends.find((x) => x.id === h.id)
      const p = e ? endPt(e) : null
      if (!s || !p) return null
      const poi = e?.poi ?? null
      return { at: p, stop: s, poi, title: s.name, href: s.href, sub: poi ? poi.where : s.pos.system }
    }
    if (h.type === 'poi' || h.type === 'gate') {
      const g = h.type === 'gate' ? route.gates.find((x) => x.id === h.id) : null
      const poi = g ? g.poi : (layout.pois.find((x) => x.slug === h.id) ?? null)
      const p = g ? endPt(g) : poi ? screenOf(poi) : null
      if (!p) return null
      const sub = poi?.gate ? t('Porte de saut vers {system}', { system: poi.gate }) : (poi?.where ?? sys.name)
      return { at: p, poi, gate: g, title: poi?.name ?? t('Saut vers {system}', { system: g?.other }), href: poi ? `/map/${poi.slug}` : null, sub }
    }
    const b = sys.bodies.find((x) => x.slug === h.id)
    const w = b ? layout.at.get(b.slug) : null
    if (!b || !w) return null
    const parent = b.parent ? sys.bodies.find((x) => x.slug === b.parent)?.name : null
    const n = layout.pois.filter((p) => p.body === b.slug).length
    return {
      at: S(w),
      body: b,
      title: b.name,
      href: `/map/${b.slug}`,
      sub: `${b.kind === 'moon' ? t('Lune de {planet}', { planet: parent }) : t('Planète')} · ${nb(n, 'lieu', 'lieux')}`,
    }
  }

  return (
    <div className="rmap" style={{ '--sys': sys.color }}>
      {involved.length > 1 ? <SystemTabs involved={involved} stops={stops} sys={sys} onPick={setSysName} /> : null}

      <div
        ref={stage}
        className={`rmap-stage${narrow ? ' is-narrow' : ''}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={() => setHover(null)}
      >
        <svg
          width={W}
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          className="rmap-svg"
          role="img"
          aria-label={t('Carte de l’itinéraire dans {system}', { system: sys.name })}
        >
          <defs>
            <StarGradient id={`rmap-star-${sys.slug}`} color={sys.color} />
          </defs>
          {/* the star and the rings */}
          {(() => {
            const c = S({ x: 0, y: 0 })
            return (
              <>
                {layout.rings.map((r, i) => (
                  <circle key={i} cx={c.x} cy={c.y} r={r * view.k} className="sm-ring" />
                ))}
                <circle cx={c.x} cy={c.y} r={58 * fit * grow} fill={`url(#rmap-star-${sys.slug})`} />
              </>
            )
          })()}
          {z >= 2
            ? layout.planets.map((b) => {
                const c = S(layout.at.get(b.slug)!)
                const rings = [...new Set(layout.moons.filter((m) => m.parent === b.slug).map((m) => m.ring))]
                return rings.map((r) => <circle key={`${b.slug}-${r}`} cx={c.x} cy={c.y} r={moonOrbit(r) * view.k} className="rmap-moon-ring" />)
              })
            : null}

          {/* worlds and moons */}
          {[...layout.planets, ...layout.moons].map((b) => {
            const p = S(layout.at.get(b.slug)!)
            const r = b.kind === 'planet' ? rPlanet : rMoon
            if (p.x < -r * 2 || p.y < -r * 2 || p.x > W + r * 2 || p.y > H + r * 2) return null
            const on = sel?.type === 'body' && sel.id === b.slug
            const visited = route.ends.some((e) => e.body === b.slug || (e.poi?.anchor.mode === 'local' && e.poi.anchor.body === b.slug))
            return (
              <g
                key={b.slug}
                transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
                className={`sm-world rmap-body${on ? ' is-on' : ''}${visited ? ' is-visited' : ''}`}
                data-hit={`body:${b.slug}`}
              >
                <WorldDisc id={`rmap-${b.slug}`} image={b.image} r={r} halo={b.kind === 'planet' ? 6 : 3} />
              </g>
            )
          })}

          {visibleStart && startBody ? <circle cx={visibleStart.x} cy={visibleStart.y} r={rOf(startBody) + 5} className="rmap-start" /> : null}

          {legPaths.map((l) => (
            <path key={`u-${l.key}`} d={l.d} className="rmap-leg-under" />
          ))}
          {legPaths.map((l) => (
            <g key={l.key} className={`rmap-leg${l.hot ? ' is-hot' : ''}${l.jump ? ' is-jump' : ''}`}>
              <path d={l.d} />
              {l.long ? (
                <path
                  d="M-5 -4.5 3 0-5 4.5"
                  transform={`translate(${l.M.x.toFixed(1)} ${l.M.y.toFixed(1)}) rotate(${l.ang.toFixed(1)})`}
                  className="rmap-arrow"
                />
              ) : null}
            </g>
          ))}

          {pois.map((p) => {
            const q = screenOf(p)
            if (q.x < -10 || q.y < -10 || q.x > W + 10 || q.y > H + 10) return null
            const cart = shops && sold.has(p.slug)
            const fill = fuel && p.services.includes('refuel')
            const on = (sel?.type === 'poi' && sel.id === p.slug) || (hover?.type === 'poi' && hover.id === p.slug)
            // the cart's other shops are badges once close enough, dots before that
            const big = (cart || fill) && (p.kind !== 'outpost' || z >= (cart ? 2.2 : 4.5))
            return (
              <g
                key={p.slug}
                transform={`translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`}
                className={`rmap-poi is-${p.kind}${p.gate ? ' is-gate' : ''}${on ? ' is-on' : ''}`}
                data-hit={`poi:${p.slug}`}
              >
                <circle r={big ? 12 : p.kind === 'outpost' ? 7 : 10} className="rmap-hit" />
                {p.gate ? (
                  <path d="M0 -6 6 0 0 6-6 0z" className="rmap-poi-mark" />
                ) : big ? (
                  <>
                    <rect x={-8.5} y={-8.5} width={17} height={17} rx={5} className={`rmap-badge${cart ? ' is-cart' : ' is-fuel'}`} />
                    <g transform="translate(-6 -6) scale(0.5)" className={`rmap-badge-g${cart ? ' is-cart' : ' is-fuel'}`}>
                      <path d={cart ? GLYPH.cart : GLYPH.fuel} />
                    </g>
                  </>
                ) : (
                  <circle r={p.kind === 'outpost' ? 3.2 : z >= 2 ? 4.6 : 3.8} className={`rmap-poi-mark${cart ? ' is-cart' : fill ? ' is-fuel' : ''}`} />
                )}
              </g>
            )
          })}

          {/* gateways of the run */}
          {route.gates.map((g) => {
            const p = endPt(g)
            if (!p) return null
            return (
              <g
                key={g.id}
                transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
                className="rmap-gate"
                data-hit={`gate:${g.id}`}
                role="button"
                tabIndex={0}
                aria-label={g.out ? t('Saut vers {system}', { system: g.other }) : t('Arrivée de {system}', { system: g.other })}
                onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && pick({ type: 'gate', id: g.id })}
              >
                <circle r={16} className="rmap-hit" />
                <path d="M0 -10 10 0 0 10-10 0z" />
                <path d={g.out ? 'M-3.5 -4 1.5 0-3.5 4' : 'M3.5 -4 -1.5 0 3.5 4'} className="rmap-gate-arrow" />
              </g>
            )
          })}

          {route.mine.map((s) => {
            const e = route.ends.find((x) => x.id === s.at)
            const p = e ? endPt(e) : null
            if (!p) return null
            const on = s.at === active || (sel?.type === 'stop' && sel.id === s.at)
            return (
              <g
                key={s.at}
                transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
                className={`rmap-stop${on ? ' is-on' : ''}`}
                data-hit={`stop:${s.at}`}
                role="button"
                tabIndex={0}
                aria-label={t('Étape {n} : {name}', { n: s.n, name: s.name })}
                onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && pick({ type: 'stop', id: s.at })}
              >
                <circle r={15} className="rmap-hit" />
                {on ? <circle r={19} className="rmap-stop-glow" /> : null}
                <circle r={on ? 13 : 11.5} className="rmap-stop-dot" />
                <text y={4.2} textAnchor="middle" className="rmap-stop-n">
                  {s.n}
                </text>
              </g>
            )
          })}

          {placed.map((l) =>
            l.cls.includes('is-stop') ? (
              <rect
                key={`bg-${l.key}`}
                x={l.box.x0.toFixed(1)}
                y={(l.box.y0 - 1).toFixed(1)}
                width={(l.box.x1 - l.box.x0).toFixed(1)}
                height={(l.box.y1 - l.box.y0 + 1).toFixed(1)}
                rx={5}
                className={`rmap-pill${l.cls.includes('is-on') ? ' is-on' : ''}`}
              />
            ) : null,
          )}
          {placed.map((l) => (
            <text key={l.key} x={l.tx.toFixed(1)} y={l.ty.toFixed(1)} textAnchor={l.anchor} className={l.cls} style={{ fontSize: l.size }}>
              {l.text}
            </text>
          ))}
        </svg>

        {card ? (
          <Card
            card={card}
            w={W}
            h={H}
            sold={card.poi ? (sold.get(card.poi.slug) ?? []) : []}
            pinned={Boolean(sel)}
            onList={(at) => onSelect(at, true)}
            onSwitch={card.gate?.other && involved.some((x) => x.name === card.gate?.other) ? () => setSysName(card.gate!.other!) : null}
            onClose={() => setSel(null)}
          />
        ) : null}

        <div className="rmap-tools">
          <button type="button" onClick={() => zoomAt(1.6)} aria-label={t('Zoomer')} title={t('Zoomer')}>
            +
          </button>
          <button type="button" onClick={() => zoomAt(1 / 1.6)} aria-label={t('Dézoomer')} title={t('Dézoomer')}>
            −
          </button>
        </div>
        <button type="button" className="rmap-recenter" onClick={() => animate(framed())}>
          <Icon name="i-route" size={14} /> {t('Recentrer')}
        </button>
      </div>

      <Legend gates={Boolean(route.gates.length || layout.pois.some((p) => p.gate))} shops={shops} setShops={setShops} fuel={fuel} setFuel={setFuel} />
    </div>
  )
}
