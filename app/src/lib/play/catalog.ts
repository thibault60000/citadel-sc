// server only; turns the snapshots into the compact PlayCatalog the browser planner runs on
import { components, ships, starBody, starmap } from '../data'
import { slugify } from '../wikelo/parse'
import { ACTIVITIES, EVENT_TRACKS, GROUPS } from './activities'
import type { ComponentClass, ComponentType, PlayCatalog, PlayPart, PlayShip, Start } from './types'
import { posOf, spot, startPoints } from './catalog-spots'
import { eventActivities, fromDef } from './catalog-activities'
import { shipUrlSlug } from '@/lib/ships/url'
import { t } from '@/i18n/runtime'

// ---------------------------------------------------------------- starts --

// one start per planet (moons and lagrange stations included); a player says "I'm around Crusader", not which
// station. The planet's main hub (its city, else its best equipped station) gives the position for distances
function starts(): Start[] {
  const { places } = starmap()
  const groups = new Map<string, { planet: string; system: string; places: typeof places }>()
  for (const p of places) {
    if (p.kind === 'outpost' || /^PYAM-|^Wikelo/.test(p.name)) continue
    // a space station of no planet (gateways between systems, Nyx's People's Service Stations) gets a separate start
    if (!p.body) {
      if (p.kind === 'station') groups.set(`${p.system}|${p.name}`, { planet: p.name, system: p.system, places: [p] })
      continue
    }
    const body = starBody(p.body)
    const planet = body?.kind === 'moon' && body.parent ? starBody(body.parent) : body
    if (!planet) continue
    const key = `${p.system}|${planet.name}`
    const g = groups.get(key) ?? { planet: planet.name, system: p.system, places: [] }
    g.places.push(p)
    groups.set(key, g)
  }
  const score = (p: (typeof places)[number]) =>
    (p.home ? 100 : 0) +
    (p.kind === 'city' ? 50 : 0) +
    (p.shipShop?.ships.length ? 20 : 0) +
    (p.rentals ? 10 : 0) +
    (p.services.refinery ? 5 : 0) +
    p.gear / 100
  return [...groups.values()]
    .map(({ planet, system, places: list }): Start => {
      const hub = [...list].sort((a, b) => score(b) - score(a))[0]
      return {
        key: slugify(planet),
        label: planet,
        where: planet,
        planet,
        system,
        pos: posOf(hub.name, system),
        kind: list.some((p) => p.kind === 'city') ? 'city' : 'station',
        home: list.some((p) => p.home),
        hub: hub.name,
        count: list.length,
        rentals: list.some((p) => p.rentals),
        shipShop: list.some((p) => Boolean(p.shipShop?.ships.length)),
        shops: list.some((p) => p.gear > 0 || p.shops.length > 0),
        refinery: list.some((p) => p.services.refinery),
      }
    })
    .sort((a, b) => Number(b.home) - Number(a.home) || a.system.localeCompare(b.system) || a.label.localeCompare(b.label))
}

// ----------------------------------------------------------------- ships --

const PART_TYPE: Record<string, ComponentType> = {
  Boucliers: 'shield',
  Générateurs: 'power',
  Refroidisseurs: 'cooler',
  'Moteur quantique': 'quantum',
}
const PART_CLASS: Record<string, ComponentClass> = {
  Militaire: 'military',
  Civil: 'civilian',
  Industriel: 'industrial',
  Furtif: 'stealth',
  Compétition: 'competition',
}

function playShips(): PlayShip[] {
  const picked = new Set([...ACTIVITIES, ...EVENT_TRACKS].flatMap((a) => a.need.picks))
  return ships()
    .filter((s) => s.kind === 'ship')
    .map((s) => ({
      slug: s.slug,
      name: s.name,
      href: `/ships/${shipUrlSlug(s.slug)}`,
      // the hangar list only needs names; pictures only for the recommended ships
      image: picked.has(s.slug) ? (s.images[0] ?? null) : null,
      size: s.size,
      cargo: s.cargo ?? 0,
      crew: s.crew.min ?? 1,
      career: s.career,
      role: s.role,
      parts: s.components.flatMap((c) =>
        PART_TYPE[c.type]
          ? c.items.flatMap((i) =>
              i.size
                ? [{ type: PART_TYPE[c.type], name: i.name, size: i.size, grade: i.grade, cls: i.class ? (PART_CLASS[i.class] ?? null) : null, count: i.count }]
                : [],
            )
          : [],
      ),
      rent: s.rent.map((r) => spot(r.place, r.system, r.price)),
      buy: s.buy
        .slice()
        .sort((a, b) => a.price - b.price)
        .slice(0, 4)
        .map((r) => spot(r.place, r.system, r.price)),
    }))
}

// the best grade sold per type, size and class, all the upgrade picker needs
function playParts(): PlayPart[] {
  const best = new Map<string, PlayPart>()
  const rank = (g: string) => ({ A: 4, B: 3, C: 2, D: 1 })[g] ?? 0
  for (const c of components().components) {
    if (c.type === 'gun' || c.type === 'radar' || c.type === 'missile' || !c.grade || !c.class || !c.shops.length) continue
    const key = `${c.type}|${c.size}|${c.class}`
    const cur = best.get(key)
    const cheapest = c.shops[0].price
    if (cur && (rank(cur.grade) > rank(c.grade) || (rank(cur.grade) === rank(c.grade) && cur.shops[0].price <= cheapest))) continue
    best.set(key, {
      name: c.name,
      type: c.type,
      size: c.size,
      grade: c.grade,
      cls: c.class,
      shops: c.shops.map((s) => spot(s.place, s.system, s.price, { planet: s.planet, moon: s.moon })),
    })
  }
  return [...best.values()]
}

export function playCatalog(now = new Date()): PlayCatalog {
  const points = startPoints()
  const all = starts()
  const ev = eventActivities(now)
  const used = new Set(all.map((s) => s.system))
  const catalog = {
    systems: starmap()
      .systems.filter((x) => used.has(x.name))
      .map((x) => ({ name: x.name, color: x.color })),
    starts: all,
    ships: playShips(),
    parts: playParts(),
    groups: GROUPS.map((g) => ({ ...g, label: t(g.label), pitch: t(g.pitch), note: g.id === 'event' ? ev.note : null })),
    // mission tags only served to pick the missions above, so the browser does not get them
    activities: [...ev.list, ...ACTIVITIES.map((d) => fromDef(d, all))].map((a) => ({
      ...a,
      missions: a.missions.map(({ tags: _t, illegal: _i, ...m }) => m),
    })),
  }
  return { points, ...catalog }
}
