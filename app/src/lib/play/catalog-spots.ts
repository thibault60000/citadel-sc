import { starBody, starPlace } from '../data'
import { placeRef } from '../links'
import { slugify } from '../wikelo/parse'
import type { Point, Pos, Spot } from './types'

const posCache = new Map<string, Pos>()

// a place name as written by the trade data, the shops or the contracts -> its starmap position
export function posOf(name: string, system: string, fallback?: { planet?: string | null; moon?: string | null }): Pos {
  const key = `${system}|${name}`
  const hit = posCache.get(key)
  if (hit) return hit
  const ref = placeRef(name, system)
  const slug = ref?.href.replace('/map/', '') ?? null
  const place = slug ? starPlace(slug) : undefined
  const body = place ? (place.body ? starBody(place.body) : undefined) : slug ? starBody(slug) : undefined
  const onMoon = body?.kind === 'moon'
  const pos: Pos = {
    system: place?.system ?? body?.system ?? system,
    planet: onMoon ? body!.parent : body ? body.slug : fallback?.planet ? slugify(fallback.planet) : null,
    moon: onMoon ? body!.slug : fallback?.moon ? slugify(fallback.moon) : null,
    place: place?.slug ?? slugify(name),
  }
  posCache.set(key, pos)
  return pos
}

// every place a spot points to, sent once since shops and rental counters repeat a lot
let points: Record<string, Point> = {}

export function startPoints(): Record<string, Point> {
  points = {}
  return points
}

export function spot(place: string, system: string, price: number, extra?: { shop?: string | null; planet?: string | null; moon?: string | null }): Spot {
  const pos = posOf(place, system, extra)
  const at = `${pos.system}/${pos.place}`
  const ref = placeRef(place, system)
  points[at] ??= { name: ref?.name ?? place, system: pos.system, pos, href: ref?.href ?? null }
  return { at, price, ...(extra?.shop ? { shop: extra.shop } : {}) }
}
