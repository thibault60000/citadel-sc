import type { MapPlace, MapSystem } from '@/lib/cart/types'
import type { Pos } from '@/lib/play/types'
import { angleOf, lagrange, moonOrbit, orbit, polar, ringCount } from '@/lib/starmap/sketch'
import { KIND_ORDER, type Poi, type Pt, type RouteStop } from './types'

const toWorld = (p: MapPlace) => p.kind === 'station'

export type Layout = ReturnType<typeof systemLayout>

export function systemLayout(sys: MapSystem | undefined) {
  const at = new Map<string, Pt>()
  if (!sys) return { at, planets: [], moons: [], pois: [], rings: [], bound: 300, gap: 20 }
  const planets = sys.bodies.filter((b) => b.kind === 'planet')
  const n = ringCount(planets)
  const gap = Math.min(26, (210 / n) * 0.55)
  for (const b of planets) at.set(b.slug, polar(b.angle, orbit(b.ring, n)))
  const moons = sys.bodies.filter((b) => b.kind === 'moon' && b.parent && at.has(b.parent))
  for (const b of moons) {
    const p = at.get(b.parent!)!
    const o = polar(b.angle, moonOrbit(b.ring))
    at.set(b.slug, { x: p.x + o.x, y: p.y + o.y })
  }
  const rim = orbit(n, n) + 46
  // surface places first, then the stations in orbit
  const local = new Map<string, MapPlace[]>()
  const pois: Poi[] = []
  for (const p of sys.places) {
    const planet = p.body ? planets.find((b) => b.slug === p.body) : undefined
    if (p.lp && planet) {
      const q = lagrange(planet.angle, orbit(planet.ring, n), p.lp, gap)
      pois.push({ ...p, anchor: { mode: 'world', ...q } })
    } else if (!p.body || !at.has(p.body)) {
      pois.push({ ...p, anchor: { mode: 'world', ...polar(angleOf(p.gate ?? p.slug), rim) } })
    } else local.set(p.body, [...(local.get(p.body) ?? []), p])
  }
  // surface places (cities, outposts) on the world's rim, stations in orbit on the other side
  for (const [body, list] of local) {
    list.sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.name.localeCompare(b.name))
    for (const surface of [true, false]) {
      const group = list.filter((p) => toWorld(p) !== surface)
      group.forEach((p, i) => pois.push({ ...p, anchor: { mode: 'local', body, i, count: group.length, surface } }))
    }
  }
  return {
    at,
    planets,
    moons,
    pois,
    rings: planets.map((b) => orbit(b.ring, n)),
    // the sketch spreads that far from the star, gateways included
    bound: rim + 30,
    gap,
  }
}

type End = { type: 'start' | 'stop' | 'gate'; id: string; poi: Poi | null; body: string | null; other?: string; out?: boolean }
export type Route = ReturnType<typeof routeIn>

// the run inside this system (stops, start, gateways crossed)
export function routeIn(sys: MapSystem | undefined, stops: RouteStop[], start: { pos: Pos }, layout: Layout) {
  const mine = stops.filter((s) => s.pos.system === sys?.name)
  const poiOf = (s: { pos: Pos }) => layout.pois.find((p) => p.slug === s.pos.place) ?? null
  const gateTo = (other: string) => layout.pois.find((p) => p.gate === other) ?? null
  const legs: { a: End; b: End }[] = []
  const startHere = start.pos.system === sys?.name
  const startEnd: End | null = startHere ? { type: 'start', id: 'start', poi: null, body: start.pos.planet ?? null } : null
  const ends: End[] = []
  const gates: End[] = []
  let prev: End | null = startEnd
  let prevSys = start.pos.system
  for (const s of stops) {
    const here = s.pos.system === sys?.name
    const end: End = { type: 'stop', id: s.at, poi: poiOf(s), body: s.pos.moon ?? s.pos.planet ?? null }
    if (here && prevSys !== sys?.name) {
      const g: End = { type: 'gate', id: `in:${prevSys}:${gates.length}`, poi: gateTo(prevSys), body: null, other: prevSys, out: false }
      gates.push(g)
      prev = g
    }
    if (!here && prevSys === sys?.name && prev) {
      const g: End = {
        type: 'gate',
        id: `out:${s.pos.system}:${gates.length}`,
        poi: gateTo(s.pos.system),
        body: null,
        other: s.pos.system,
        out: true,
      }
      gates.push(g)
      legs.push({ a: prev, b: g })
      prev = null
    }
    if (here) {
      if (prev) legs.push({ a: prev, b: end })
      ends.push(end)
      prev = end
    }
    prevSys = s.pos.system
  }
  return { mine, legs, ends, gates, startEnd }
}

// world point of a stop, a gateway or a place (a place around its world counts as the world itself)
export const worldOf = (layout: Layout, poi: Poi | null, body: string | null, other?: string): Pt | null => {
  if (poi?.anchor.mode === 'world') return poi.anchor
  if (poi?.anchor.mode === 'local') return layout.at.get(poi.anchor.body) ?? null
  if (body && layout.at.get(body)) return layout.at.get(body)!
  if (other) return polar(angleOf(other), layout.bound - 30)
  return null
}
