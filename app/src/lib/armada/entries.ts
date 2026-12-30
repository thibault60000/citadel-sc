// turns a fleet and a scene into drawable entries (one per ship, or per set of identical copies) with render, real
// size and group. Pure
import type { FleetShip } from '../fleet/model'
import type { ViewId } from '../fleet/media'
import type { Scene } from './model'

// catalogue ship as sent by the server
export interface ArmadaShip {
  slug: string
  name: string
  maker: string | null
  role: string | null
  // 1 to 6
  size: number | null
  sizeLabel: string | null
  // metres
  length: number
  beam: number | null
  height: number | null
  // FleetYards has renders or a 3D model, so it can be put on a scene
  drawn: boolean
  // sold but not in the game yet
  concept?: boolean
}

// site URL and height over width (FleetYards crops tight on the ship)
export type Render = [src: string, aspect: number]

// as returned by /api/armada/media
export interface ShipMedia {
  // metres of the model the renders come from, used for their scale (the game's figures shown in captions leave
  // out antennas or guns the render shows)
  dims: { length: number; beam: number | null; iso: number | null } | null
  // landed size (wings folded, gear down), used for the landed renders
  landedDims?: { length: number; beam: number | null; iso: number | null } | null
  flight: Partial<Record<ViewId, Render>>
  landed: Partial<Record<ViewId, Render>>
  // textured 3D model and the official paints that can be rendered on it
  model: string | null
  paints: { slug: string; name: string; image: string | null; base: string; orm: string | null; stencil: string | null }[]
  // holoviewer model the browser renders when there is no render at all (ship not in the game yet)
  holo?: string | null
}

export interface Entry {
  // first fleet ship of the identical set, and all of them
  id: string
  ids: string[]
  count: number
  ship: ArmadaShip
  // caption lines
  name: string
  sub: string
  // without the maker, for tight captions
  subShort: string
  view: ViewId
  landed: boolean
  flip: boolean
  // turned a quarter, nose up
  rot: boolean
  src: string | null
  paint: string | null
  // rendered by the browser from the holoviewer model (no FleetYards render)
  holo: boolean
  // metres across, and height over width
  mw: number
  ar: number
  // ship length in metres, for the scale
  len: number
  group: string
  groupName: string
  // placed by hand
  pos: { x: number; y: number } | null
  z: number
  // size relative to the scene's scale, when placed by hand
  s: number
}

// angled renders are isometric, as wide as the ship's outline along a diagonal (measured by the data script)
// without that measure, use the usual share of the bounding box
const ISO_OF_BOX = 0.535
// fallback for unmeasured renders, from the proportions of the others
const USUAL: Record<ViewId, number> = { angled: 0.6, angledRear: 0.6, top: 0.7, bottom: 0.7, side: 0.28, starboard: 0.28, front: 0.4, rear: 0.4 }

// null when the beam is needed and unknown
export function viewMetres(view: ViewId, s: { length: number; beam: number | null; iso?: number | null }): number | null {
  if (view === 'front' || view === 'rear') return s.beam
  if (view === 'angled' || view === 'angledRear') return s.iso ?? (s.length + (s.beam ?? s.length * 0.6)) * ISO_OF_BOX
  return s.length
}

// landed when asked and available, else in flight
export function renderOf(m: ShipMedia | undefined, view: ViewId, landed: boolean): { render: Render; landed: boolean } | null {
  const l = landed ? m?.landed[view] : undefined
  if (l) return { render: l, landed: true }
  const f = m?.flight[view]
  return f ? { render: f, landed: false } : null
}

// browser render with an official paint (lib/armada/paint-render.ts)
export interface PaintedRender {
  url: string
  aspect: number
  across: number
}
export const paintKey = (slug: string, paint: string, view: ViewId) => `${slug}|${paint}|${view}`
// pseudo paint for holoviewer renders
export const HOLO = 'holo'

interface EntryText {
  // « 24,6 m »
  metres: (n: number) => string
  other: string
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

export function buildEntries(
  fleet: FleetShip[],
  scene: Scene,
  catalog: Map<string, ArmadaShip>,
  media: Map<string, ShipMedia>,
  text: EntryText,
  painted: Map<string, PaintedRender> = new Map(),
): { entries: Entry[]; missing: FleetShip[] } {
  const custom = new Map(scene.groups.map((g) => [g.id, g.name]))
  const entries: Entry[] = []
  const missing: FleetShip[] = []
  const merged = new Map<string, Entry>()
  for (const f of fleet) {
    const o = scene.ships[f.id] ?? {}
    if (o.hidden) continue
    const ship = catalog.get(f.slug)
    if (!ship) {
      missing.push(f)
      continue
    }
    const m = media.get(f.slug)
    // the ship's view, else the scene's, else the first one FleetYards has
    const wanted = [o.view, scene.view, 'angled', 'side', 'top'].filter((v): v is ViewId => Boolean(v))
    const flying = m?.dims ?? ship
    // landed renders use the landed size (folded wings) when known, else the flight size
    const dimsOf = (v: ViewId) => (renderOf(m, v, scene.landed)?.landed && m?.landedDims ? m.landedDims : flying)
    // no FleetYards render but a 3D model, so the browser renders the asked view (placeholder meanwhile)
    const holo = Boolean(m?.holo && !Object.keys(m.flight).length)
    const view = holo ? wanted[0] : (wanted.find((v) => renderOf(m, v, scene.landed) && viewMetres(v, dimsOf(v))) ?? null)
    const r = view && !holo ? renderOf(m, view, scene.landed) : null
    if (!view || (!r && !holo)) {
      missing.push(f)
      continue
    }
    const paint = f.paint && m?.model && m.paints.some((p) => p.slug === f.paint) ? f.paint : null
    // once rendered, the painted ship replaces FleetYards' render with its exact size
    const own = paint ? painted.get(paintKey(f.slug, paint, view)) : holo ? painted.get(paintKey(f.slug, HOLO, view)) : undefined
    const flat = view === 'top' || view === 'bottom'
    const rot = flat && scene.noseUp
    const dims = dimsOf(view)
    const across = own?.across ?? viewMetres(view, dims) ?? dims.length
    const aspect = own?.aspect ?? (r?.render[1] || USUAL[view])
    const group =
      scene.groupBy === 'maker'
        ? (ship.maker ?? '')
        : scene.groupBy === 'role'
          ? (ship.role ?? '')
          : scene.groupBy === 'size'
            ? String(ship.size ?? 0)
            : scene.groupBy === 'custom' && o.group && custom.has(o.group)
              ? o.group
              : ''
    const groupName =
      scene.groupBy === 'none'
        ? ''
        : scene.groupBy === 'custom'
          ? (custom.get(group) ?? text.other)
          : scene.groupBy === 'size'
            ? (ship.sizeLabel ?? text.other)
            : group || text.other
    const e: Entry = {
      id: f.id,
      ids: [f.id],
      count: 1,
      ship,
      name: f.nickname || ship.name,
      sub: [f.nickname ? ship.name : ship.maker, text.metres(ship.length)].filter(Boolean).join(' · '),
      subShort: text.metres(ship.length),
      view,
      landed: Boolean(r?.landed) && !own,
      flip: Boolean(o.flip),
      rot,
      src: own?.url ?? r?.render[0] ?? null,
      paint,
      holo,
      mw: rot ? across * aspect : across,
      ar: rot ? 1 / aspect : aspect,
      len: dims.length,
      group,
      groupName,
      pos: o.x !== undefined && o.y !== undefined ? { x: o.x, y: o.y } : null,
      z: o.z ?? 0,
      s: o.s ?? 1,
    }
    if (scene.merge) {
      const key = [f.slug, f.nickname, paint, view, e.flip, group].join('|')
      const first = merged.get(key)
      if (first) {
        first.ids.push(f.id)
        first.count += 1
        continue
      }
      merged.set(key, e)
    }
    entries.push(e)
  }
  return { entries: sortEntries(entries, scene), missing }
}

// groups one after the other, ships within each in the chosen order
function sortEntries(entries: Entry[], scene: Scene): Entry[] {
  const by: Record<Scene['sort'], (a: Entry, b: Entry) => number> = {
    size: (a, b) => b.len - a.len,
    sizeAsc: (a, b) => a.len - b.len,
    name: (a, b) => collator.compare(a.name, b.name),
    maker: (a, b) => collator.compare(a.ship.maker ?? '', b.ship.maker ?? '') || b.len - a.len,
    role: (a, b) => collator.compare(a.ship.role ?? '', b.ship.role ?? '') || b.len - a.len,
  }
  const order = new Map(scene.groups.map((g, i) => [g.id, i]))
  const rank = (e: Entry) => {
    if (scene.groupBy === 'custom') return order.get(e.group) ?? 1_000
    if (scene.groupBy === 'size') return -Number(e.group)
    return 0
  }
  return [...entries].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      // ungrouped ships last
      Number(!a.group) - Number(!b.group) ||
      (scene.groupBy === 'maker' || scene.groupBy === 'role' ? collator.compare(a.groupName, b.groupName) : 0) ||
      by[scene.sort](a, b) ||
      collator.compare(a.name, b.name) ||
      a.id.localeCompare(b.id),
  )
}

// ship and maker counts for the picture's foot
interface FleetStats {
  ships: number
  makers: number
}

export function fleetStats(entries: Entry[]): FleetStats {
  const makers = new Set<string>()
  let ships = 0
  for (const e of entries) {
    ships += e.count
    if (e.ship.maker) makers.add(e.ship.maker)
  }
  return { ships, makers: makers.size }
}

// the fleet when shown, then ships added to this scene only
export function roster(fleet: FleetShip[], scene: Pick<Scene, 'fleet' | 'extra'>): FleetShip[] {
  const extra = scene.extra.map((x): FleetShip => ({
    id: x.id,
    slug: x.slug,
    nickname: x.nickname,
    origin: null,
    build: null,
    added: '',
    ...(x.paint ? { paint: x.paint } : {}),
  }))
  return scene.fleet ? [...fleet, ...extra] : extra
}
