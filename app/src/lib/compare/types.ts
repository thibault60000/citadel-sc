import type { CartItem } from '../cart/types'
import type { CrateSize } from '../ships/cargo'
import type { HoldGrid } from '../ships/types'

export type CompareKind = 'ship' | 'gear' | 'part' | 'mining'

// enough for the tray's thumbnail and for the server to rebuild the item
export interface CompareRef {
  // `<kind>:<slug>`
  key: string
  kind: CompareKind
  // only items of one family compare: ship, armor-core, weapon, shield, laser…
  family: string
  familyLabel: string
  name: string
  image: string | null
}

export interface CompareStat {
  id: string
  label: string
  unit?: string
  v: number | null
  // shown instead of the number (a duration, a temperature range)
  text?: string
  // absent means informative only (no best, no score)
  better?: 'high' | 'low'
  // standing in its family, 0 (worst) to 1 (best), already oriented
  pct?: number | null
  // STAT_ICON key
  glyph?: string
}

export interface CompareGroup {
  id: string
  label: string
  icon: string
  stats: CompareStat[]
}

// info feeds the hover card when the catalogue knows the part
export interface CompareShipPart {
  name: string
  size: number | null
  count: number
  info?: { slug: string; maker: string | null; grade: string | null; class: string | null; kind: string | null; image: string | null; rows: [string, string][] }
  // shown beside it (« 1 093 DPS · Canon balistique · 1 600 m »); total is its share of the slot's total
  facts?: string[]
  total?: number
}

export interface CompareShip {
  hold: HoldGrid[]
  crates: CrateSize[]
  // why the next crate size stays on the dock, when known
  holdNote: string | null
  // total only when adding the parts means something (DPS, damage, shield points…)
  loadout: { id: string; label: string; glyph: string; parts: CompareShipPart[]; total?: { v: number; unit: string } }[]
}

// shown as badges
export interface CompareTier {
  size: number | null
  cls: string | null
  grade: string | null
}

export interface CompareItem extends CompareRef {
  href: string
  sub: string | null
  tier?: CompareTier
  // [filter, value] for the picker, « Classe » → « Militaire »
  facets?: [string, string][]
  groups: CompareGroup[]
  cart: CartItem | null
  ship?: CompareShip
}

// weights are stat id -> weight
export interface CompareProfile {
  id: string
  label: string
  weights: Record<string, number>
}
