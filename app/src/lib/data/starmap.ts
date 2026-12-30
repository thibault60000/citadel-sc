import type { Body, Place, StarmapFile } from '../starmap/types'
import type { ZoneGrid } from '../contested/zones'
import type { PlanGridFile } from '../plans/plans'
import type { NyxMap } from '../nyx1/map'
import { fill, snapshot } from './snapshot'

export function starmap(): StarmapFile {
  return snapshot<StarmapFile>('starmap.json', { systems: [], bodies: [], places: [] }, (m) => {
    for (const b of m.bodies) if (!b.image) b.image = fill('body', b.slug)
    // a station or outpost with no picture takes its fill picture, else its world's
    const body = new Map(m.bodies.map((b) => [b.slug, b]))
    for (const p of m.places) if (!p.image) p.image = fill('place', p.slug) ?? (p.body ? body.get(p.body)?.image : null) ?? null
    return m
  })
}

export function starBody(slug: string): Body | undefined {
  return starmap().bodies.find((b) => b.slug === slug)
}

export function starPlace(slug: string): Place | undefined {
  return starmap().places.find((p) => p.slug === slug)
}

export function contestedGrid(slug: string): ZoneGrid | undefined {
  return snapshot<Record<string, ZoneGrid>>('contested-grid.json', {})[slug]
}

export function plansGrid(id: string): PlanGridFile | undefined {
  return snapshot<Record<string, PlanGridFile>>('plans-grid.json', {})[id]
}

export const nyxMap = (): NyxMap => snapshot<NyxMap>('nyx1-map.json', { zoneShare: {}, biomeShare: {}, sectors: [], places: [] })
