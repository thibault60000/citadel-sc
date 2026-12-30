import crypto from 'node:crypto'
import type { Ship } from '../ships/types'
import { classKey, type FleetyardsShipRow } from '../ships/crosscheck'
import type { FleetyardsMediaRow } from '../fleet/media'
import type { ShipMedia } from '../armada/entries'
import type { MockupSource } from '../mockups/store'
import { snapshot } from './snapshot'
import { baseShip, ship, shipImage } from './ships'

// pages only get an opaque /mockups/<key> address that redirects to the file
const holoKey = (url: string) => crypto.createHash('sha256').update(url).digest('hex').slice(0, 16)
// each key also names its ship, so lib/mockups/store.ts can ask FleetYards for a new address when the snapshot's is dead
let holoSources: Map<string, MockupSource> | null = null
export function holoSource(key: string): MockupSource | null {
  if (!holoSources) {
    const map = new Map<string, MockupSource>()
    const add = (src: MockupSource) => map.set(holoKey(src.url), src)
    for (const r of snapshot<{ ships: FleetyardsShipRow[] }>('fleetyards-ships.json', { ships: [] }).ships)
      if (r.holo) add({ kind: 'holo', url: r.holo, slug: r.slug, className: r.className })
    // textured models and paint textures, rendered by the « Armada » in the browser
    for (const r of mediaRows()) {
      if (r.model) add({ kind: 'model', url: r.model, slug: r.slug })
      for (const p of r.paints)
        for (const layer of ['base', 'orm', 'stencil'] as const) {
          const url = p[layer]
          if (url) add({ kind: 'paint', url, slug: r.slug, paint: p.slug, layer })
        }
    }
    holoSources = map
  }
  return holoSources.get(key) ?? null
}

const mediaRows = () => snapshot<{ ships: FleetyardsMediaRow[] }>('fleetyards-media.json', { ships: [] }).ships
let mediaByClass: Map<string, FleetyardsMediaRow> | null = null
// the ship's own media, else its hull's
export function shipMedia(s: Ship): ShipMedia | null {
  mediaByClass ??= new Map(mediaRows().map((r) => [classKey(r.className), r]))
  const drawn = (r: FleetyardsShipRow) => Object.keys(mediaByClass!.get(classKey(r.className))?.flight ?? {}).length > 0
  const row = fleetyardsRow(s, drawn)
  const m = row && mediaByClass.get(classKey(row.className))
  if (!m) {
    // no render at all (most ships not in the game yet), so the browser renders the holoviewer model itself
    const holo = shipHolo(s)
    return holo && s.dims?.length
      ? { dims: { length: s.dims.length, beam: s.dims.beam || null, iso: null }, landedDims: null, flight: {}, landed: {}, model: null, paints: [], holo }
      : null
  }
  const file = (u: string | null) => (u ? `/mockups/${holoKey(u)}` : null)
  return {
    dims: row.length ? { length: row.length, beam: row.beam, iso: m.iso ?? null } : null,
    landedDims: m.landedDims ? { ...m.landedDims, iso: m.isoLanded ?? null } : null,
    flight: m.flight,
    landed: m.landed,
    model: file(m.model),
    // paints need a textured model to render on
    paints: m.model
      ? m.paints.map((p) => ({ slug: p.slug, name: p.name, image: p.image, base: file(p.base)!, orm: file(p.orm), stencil: file(p.stencil) }))
      : [],
    holo: null,
  }
}
// ships FleetYards has no model of -> the hull they share: the navy's F8A is an F8C, wikelo's Hornet a Super Hornet Mk II
const FLEETYARDS_HULL: Record<string, string> = {
  anvl_lightning_f8: 'anvl_lightning_f8c',
  anvl_hornet_f7_mk2_collector_mod: 'anvl_hornet_f7cm_mk2',
}
// own row, else the hull's (the class name it starts with, "drak_golem_ox" -> "drak_golem"), else the one FleetYards
// names after the gold standard rework or the PU ("rsi_constellation_taurus_gs", "aegs_idris_m_pu")
function fleetyardsOwn(rows: FleetyardsShipRow[], cls: string | null | undefined): FleetyardsShipRow | null {
  const key = FLEETYARDS_HULL[classKey(cls)] ?? classKey(cls)
  if (!key) return null
  return (
    rows.find((r) => classKey(r.className) === key) ??
    rows.filter((r) => key.startsWith(`${classKey(r.className)}_`)).sort((a, b) => b.className.length - a.className.length)[0] ??
    rows.find((r) => classKey(r.className) === `${key}_gs` || classKey(r.className) === `${key}_pu`) ??
    null
  )
}
// RSI holoviewer model, own or the hull's, else the base ship's for a wikelo special
export function shipHolo(s: Ship): string | null {
  const url = holoUrl(s)
  return url ? `/mockups/${holoKey(url)}` : null
}
function holoUrl(s: Ship): string | null {
  const rows = snapshot<{ ships: FleetyardsShipRow[] }>('fleetyards-ships.json', { ships: [] }).ships.filter((r) => r.holo)
  const own = (cls: string | null | undefined) => fleetyardsOwn(rows, cls)
  return (own(s.className) ?? own(baseShip(s.nameEn)?.className))?.holo ?? null
}

// same search as the holo, among rows that pass `has`
function fleetyardsRow(s: Ship, has: (r: FleetyardsShipRow) => boolean): FleetyardsShipRow | null {
  const rows = snapshot<{ ships: FleetyardsShipRow[] }>('fleetyards-ships.json', { ships: [] }).ships.filter(has)
  const own = (cls: string | null | undefined) => fleetyardsOwn(rows, cls)
  return own(s.className) ?? own(baseShip(s.nameEn)?.className)
}

// cut-out for fleet charts, nose up, from above
export const shipChart = (s: Ship): string | null => fleetyardsRow(s, (r) => Boolean(r.chart))?.chart ?? null

export function shipViews(s: Ship): { top: string | null; side: string | null; front: string | null; angled: string | null } | null {
  const v = fleetyardsRow(s, (r) => Boolean(r.views && (r.views.top || r.views.side || r.views.front || r.views.angled)))?.views
  return v ? { top: v.top, side: v.side, front: v.front, angled: v.angled } : null
}

// for /ships/modules: plan is the top render the bays are drawn on. From the first sheet, else from the hull's
// FleetYards row (no sheet yet, like the Galaxy)
export function modularArt(slugs: string[], hull?: string): { plan: string | null; angled: string | null; photo: string | null } {
  const s = slugs.map((slug) => ship(slug)).find((x) => x != null)
  if (s) {
    const v = shipViews(s)
    return { plan: v?.top ?? null, angled: v?.angled ?? null, photo: shipImage(s) }
  }
  const row = hull
    ? snapshot<{ ships: FleetyardsShipRow[] }>('fleetyards-ships.json', { ships: [] }).ships.find((r) => classKey(r.className) === classKey(hull))
    : undefined
  return { plan: row?.views?.top ?? null, angled: row?.views?.angled ?? null, photo: row?.image ?? null }
}
