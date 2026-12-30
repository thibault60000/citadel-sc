// « Armada » scenes, each a different picture of the same fleet (view side, order, groups, scale, texts, look)
// pure, shared by the page, the tests and share links
import { VIEW_IDS, type ViewId } from '../fleet/media'

export type { ViewId }

// stage units = pixels of the picture at its normal size
export const FORMATS = {
  wide: { w: 2000, h: 1125, ratio: '16:9' },
  square: { w: 1600, h: 1600, ratio: '1:1' },
  portrait: { w: 1600, h: 2000, ratio: '4:5' },
  story: { w: 1125, h: 2000, ratio: '9:16' },
  banner: { w: 2400, h: 800, ratio: '3:1' },
  ultra: { w: 2520, h: 1080, ratio: '21:9' },
} as const
export type FormatId = keyof typeof FORMATS
export const FORMAT_IDS = Object.keys(FORMATS) as FormatId[]

export const BG_IDS = ['nebula', 'void', 'jump', 'hangar', 'blueprint', 'carbon', 'clear'] as const
export type BgId = (typeof BG_IDS)[number]
// backgrounds that are images, the others are drawn
export const BG_IMAGE: Partial<Record<BgId, string>> = { nebula: '/space/nebula.webp' }
// floor start, as a fraction from the top
export const BG_HORIZON: Partial<Record<BgId, number>> = { hangar: 0.62 }

export const ACCENTS = {
  cyan: '#55b4e0',
  amber: '#ee8d45',
  green: '#74c27a',
  violet: '#a890e8',
  red: '#e5574a',
  white: '#ece6d8',
} as const
export type AccentId = keyof typeof ACCENTS
export const ACCENT_IDS = Object.keys(ACCENTS) as AccentId[]

export const SORTS = ['size', 'sizeAsc', 'name', 'maker', 'role'] as const
export type SortId = (typeof SORTS)[number]
export const GROUPS = ['none', 'maker', 'role', 'size', 'custom'] as const
export type GroupId = (typeof GROUPS)[number]
export const SCALES = ['true', 'soft', 'equal'] as const
export type ScaleId = (typeof SCALES)[number]
export const LABELS = ['full', 'name', 'none'] as const
export type LabelId = (typeof LABELS)[number]
export const LABEL_SIZES = ['s', 'm', 'l'] as const
export type LabelSize = (typeof LABEL_SIZES)[number]

// per-ship overrides, keyed by the ship's fleet id
export interface SceneShip {
  hidden?: true
  // view and mirror that differ from the rest of the scene
  view?: ViewId
  flip?: true
  // set by hand
  group?: string
  // placed by hand; centre in stage units, z higher is in front
  x?: number
  y?: number
  z?: number
  // placed by hand; size relative to the scene's scale (a farther ship is drawn smaller)
  s?: number
}

// a ship on the scene that is not in the fleet
export interface SceneExtra {
  id: string
  slug: string
  nickname: string
  paint?: string
}

export interface SceneGroup {
  id: string
  name: string
}

export interface SceneText {
  id: string
  text: string
  x: number
  y: number
  // letter height, stage units
  size: number
}

// hand-drawn frame around ships, like a fieldset, with an optional caption on its edge
export const FRAME_SHAPES = ['rect', 'round'] as const
export type FrameShape = (typeof FRAME_SHAPES)[number]
export interface SceneFrame {
  id: string
  shape: FrameShape
  // box in stage units; a round frame fills it
  x: number
  y: number
  w: number
  h: number
  label: string
  // caption letter height, stage units
  size: number
  // defaults to the scene's colour
  color?: AccentId
  dashed?: true
}
export const MAX_FRAMES = 24

export interface Scene {
  id: string
  name: string
  // whether the fleet's ships are shown; `extra` are added to this scene only
  fleet: boolean
  extra: SceneExtra[]
  format: FormatId
  view: ViewId
  // landing gear down where FleetYards has the render
  landed: boolean
  // in top or bottom view, the nose points up instead of left
  noseUp: boolean
  // « auto » lets the page lay ships out, « free » keeps each where it was put
  arrange: 'auto' | 'free'
  sort: SortId
  groupBy: GroupId
  scale: ScaleId
  // free layout: stage units per metre, and caption size relative to the tidy layout
  zoom: number
  textScale: number
  // a ship owned several times is drawn once with its count
  merge: boolean
  labels: LabelId
  labelSize: LabelSize
  bg: BgId
  accent: AccentId
  title: string
  subtitle: string
  stats: boolean
  ruler: boolean
  halo: boolean
  ships: Record<string, SceneShip>
  groups: SceneGroup[]
  texts: SceneText[]
  frames: SceneFrame[]
}

export interface Armada {
  v: 1
  scenes: Scene[]
  // id of the last open scene
  current: string
}

export const newId = () => Math.random().toString(36).slice(2, 10)

export const defaultScene = (name = ''): Scene => ({
  id: newId(),
  name,
  fleet: true,
  extra: [],
  format: 'wide',
  view: 'angled',
  landed: false,
  noseUp: false,
  arrange: 'auto',
  sort: 'size',
  groupBy: 'none',
  scale: 'true',
  zoom: 4,
  textScale: 1,
  merge: true,
  labels: 'full',
  labelSize: 'm',
  bg: 'nebula',
  accent: 'cyan',
  title: '',
  subtitle: '',
  stats: true,
  ruler: true,
  halo: true,
  ships: {},
  groups: [],
  texts: [],
  frames: [],
})

const oneOf = <T extends string>(list: readonly T[], v: unknown, fallback: T): T => (list.includes(v as T) ? (v as T) : fallback)
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').slice(0, max) : '')
const finite = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : undefined)
const ID = /^[\w-]{1,24}$/
export const MAX_EXTRA = 150

function cleanShip(raw: unknown): SceneShip | null {
  if (!raw || typeof raw !== 'object') return null
  const x = raw as Record<string, unknown>
  const out: SceneShip = {}
  if (x.hidden === true) out.hidden = true
  if (VIEW_IDS.includes(x.view as ViewId)) out.view = x.view as ViewId
  if (x.flip === true) out.flip = true
  if (typeof x.group === 'string' && ID.test(x.group)) out.group = x.group
  const px = finite(x.x)
  const py = finite(x.y)
  if (px !== undefined && py !== undefined) {
    out.x = px
    out.y = py
  }
  const z = finite(x.z)
  if (z !== undefined) out.z = z
  if (typeof x.s === 'number' && Number.isFinite(x.s) && x.s !== 1) out.s = Math.min(8, Math.max(0.1, Math.round(x.s * 1000) / 1000))
  return Object.keys(out).length ? out : null
}

// checks every field from the browser, an account or a link; anything unknown falls back to its default
export function cleanScene(raw: unknown): Scene {
  const d = defaultScene()
  if (!raw || typeof raw !== 'object') return d
  const x = raw as Record<string, unknown>
  const ships: Record<string, SceneShip> = {}
  if (x.ships && typeof x.ships === 'object')
    for (const [id, s] of Object.entries(x.ships as Record<string, unknown>).slice(0, 400)) {
      const c = ID.test(id) ? cleanShip(s) : null
      if (c) ships[id] = c
    }
  const groups = (Array.isArray(x.groups) ? x.groups : [])
    .flatMap((g: unknown) => {
      const r = g as Partial<SceneGroup> | null
      return r && typeof r.id === 'string' && ID.test(r.id) ? [{ id: r.id, name: text(r.name, 40) }] : []
    })
    .slice(0, 24)
  const texts = (Array.isArray(x.texts) ? x.texts : [])
    .flatMap((g: unknown) => {
      const r = g as Partial<SceneText> | null
      const px = finite(r?.x)
      const py = finite(r?.y)
      if (!r || typeof r.id !== 'string' || !ID.test(r.id) || px === undefined || py === undefined) return []
      return [{ id: r.id, text: text(r.text, 80), x: px, y: py, size: Math.min(160, Math.max(14, finite(r.size) ?? 40)) }]
    })
    .slice(0, 24)
  const frames = (Array.isArray(x.frames) ? x.frames : [])
    .flatMap((g: unknown) => {
      const r = g as Partial<SceneFrame> | null
      const [px, py, w, h] = [finite(r?.x), finite(r?.y), finite(r?.w), finite(r?.h)]
      if (!r || typeof r.id !== 'string' || !ID.test(r.id) || px === undefined || py === undefined || w === undefined || h === undefined || w < 10 || h < 10)
        return []
      const frame: SceneFrame = {
        id: r.id,
        shape: oneOf(FRAME_SHAPES, r.shape, 'rect'),
        x: px,
        y: py,
        w: Math.min(6000, w),
        h: Math.min(6000, h),
        label: text(r.label, 60),
        size: Math.min(160, Math.max(14, finite(r.size) ?? 32)),
      }
      if (ACCENT_IDS.includes(r.color as AccentId)) frame.color = r.color
      if (r.dashed === true) frame.dashed = true
      return [frame]
    })
    .slice(0, MAX_FRAMES)
  const extra = (Array.isArray(x.extra) ? x.extra : [])
    .flatMap((g: unknown) => {
      const r = g as Partial<SceneExtra> | null
      if (!r || typeof r.id !== 'string' || !ID.test(r.id) || typeof r.slug !== 'string' || !/^[\w-]{1,80}$/.test(r.slug)) return []
      const paint = typeof r.paint === 'string' && /^[\w-]{1,60}$/.test(r.paint) ? { paint: r.paint } : {}
      return [{ id: r.id, slug: r.slug, nickname: text(r.nickname, 40), ...paint }]
    })
    .slice(0, MAX_EXTRA)
  return {
    id: typeof x.id === 'string' && ID.test(x.id) ? x.id : d.id,
    name: text(x.name, 40),
    fleet: x.fleet !== false,
    extra,
    format: oneOf(FORMAT_IDS, x.format, d.format),
    view: oneOf(VIEW_IDS, x.view, d.view),
    landed: x.landed === true,
    noseUp: x.noseUp === true,
    arrange: x.arrange === 'free' ? 'free' : 'auto',
    sort: oneOf(SORTS, x.sort, d.sort),
    groupBy: oneOf(GROUPS, x.groupBy, d.groupBy),
    scale: oneOf(SCALES, x.scale, d.scale),
    zoom: typeof x.zoom === 'number' && Number.isFinite(x.zoom) ? Math.min(400, Math.max(0.01, x.zoom)) : d.zoom,
    textScale: typeof x.textScale === 'number' && Number.isFinite(x.textScale) ? Math.min(3, Math.max(0.3, Math.round(x.textScale * 1000) / 1000)) : 1,
    merge: x.merge !== false,
    labels: oneOf(LABELS, x.labels, d.labels),
    labelSize: oneOf(LABEL_SIZES, x.labelSize, d.labelSize),
    bg: oneOf(BG_IDS, x.bg, d.bg),
    accent: oneOf(ACCENT_IDS, x.accent, d.accent),
    title: text(x.title, 60),
    subtitle: text(x.subtitle, 80),
    stats: x.stats !== false,
    ruler: x.ruler !== false,
    halo: x.halo !== false,
    ships,
    groups,
    texts,
    frames,
  }
}

export const MAX_SCENES = 12

export function cleanArmada(raw: unknown): Armada {
  const x = raw && typeof raw === 'object' ? (raw as Partial<Armada>) : {}
  const seen = new Set<string>()
  const scenes = (Array.isArray(x.scenes) ? x.scenes : [])
    .map(cleanScene)
    .filter((s) => !seen.has(s.id) && seen.add(s.id))
    .slice(0, MAX_SCENES)
  const current = typeof x.current === 'string' && scenes.some((s) => s.id === x.current) ? x.current : (scenes[0]?.id ?? '')
  return { v: 1, scenes, current }
}
