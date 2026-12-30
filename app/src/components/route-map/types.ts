import type { MapPlace } from '@/lib/cart/types'
import type { Pos } from '@/lib/play/types'

export interface RouteStop {
  at: string
  n: number
  name: string
  pos: Pos
  href: string | null
  buys: { name: string; qty: number; price: number }[]
  // a stop where trade loads are sold; `buys` then lists what is sold and for how much
  sell?: boolean
  subtotal: number
}

export interface View {
  // world point at the centre of the frame, and pixels per world unit
  cx: number
  cy: number
  k: number
}
export interface Pt {
  x: number
  y: number
}
export type Hit = { type: 'stop' | 'poi' | 'body' | 'gate'; id: string }

// where a place hangs: a fixed point of the sketch, or a ring around its world that follows the zoom
type Anchor = { mode: 'world'; x: number; y: number } | { mode: 'local'; body: string; i: number; count: number; surface: boolean }
export interface Poi extends MapPlace {
  anchor: Anchor
}

export const KIND_ORDER = { city: 0, station: 1, outpost: 2 }
export const MAX_ZOOM = 12
// below that width, the card opens as a sheet at the bottom of the map
export const NARROW = 520
