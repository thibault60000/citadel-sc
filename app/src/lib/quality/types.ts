// the quality reports under data-snapshot/quality, read by /tracker
import type { CrossCheckStats } from '../ships/crosscheck'

export interface BuildSignal {
  label: string
  // signals of one family share a pipeline and count once toward a new patch
  family: string
  // as the source spells it, and in the canonical spelling
  raw: string | null
  build: string | null
  // when this source last moved to the build it reports
  since: string | null
  // set when the source did not answer this time; its last known build is kept
  error?: string
}

export interface Patch {
  from: string | null
  to: string
  at: string
  // the sources that reached it first
  signals: string[]
}

export interface BuildsFile {
  current: string | null
  previous: string | null
  since: string | null
  perSource: Record<string, BuildSignal>
  patches: Patch[]
}

export interface Issue {
  field: string
  count: number
  examples: string[]
}
export interface StaticJump extends Issue {
  // the build did not change during the run, so the stat moved on its own
  withoutPatch: boolean
}
export interface QualityReport {
  dataset: string
  file: string
  rows: number
  build?: string | null
  placeholders?: { excluded: string[]; images: string[]; nested: string[]; reported: string[] }
  outOfBounds?: Issue[]
  // fill rate of every declared field, 0..1
  fill?: Record<string, number>
  fillDrops?: { field: string; before: number; now: number }[]
  staticJumps?: StaticJump[]
  // dates rather than ages, so the file does not change by itself as days go by; past ITEM_PRICE_STALE_DAYS a
  // price carries a warning where it is shown
  priceDates?: { dated: number; undated: number; median: string | null; newest: string | null }
  warnings?: string[]
  rejected?: string
  crossCheck?: CrossCheckStats
}
