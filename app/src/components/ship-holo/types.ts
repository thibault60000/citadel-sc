import type { StatIcon } from '@/components/stat-glyph'

export type Look = 'hull' | 'holo' | 'citadelle' | 'paint'
export type Mode = '3d' | 'plan'
export type State = 'loading' | 'ready' | 'error'

// textured model and official paints (site addresses)
export interface HoloSkinPaint {
  slug: string
  name: string
  image: string | null
  base: string
  orm: string | null
  stencil: string | null
}
export interface HoloSkins {
  model: string
  paints: HoloSkinPaint[]
}
// progress of the asked paint: the textured model coming in (ratio), then the paint applied
export type SkinLoad = { state: 'idle' } | { state: 'model'; ratio: number } | { state: 'paint' } | { state: 'error' }

export interface HoloFact {
  icon: StatIcon
  tone: 'cyan' | 'green' | 'violet' | 'amber'
  label: string
  value: string
  sub?: string
}
export type HoloDims = { length: number; beam: number; height: number }

// loading step (index in the loader's list) and the download's bytes
export type Load = { step: number; loaded: number; total: number }
