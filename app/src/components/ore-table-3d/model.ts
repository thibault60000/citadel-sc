export interface OreBar {
  slug: string
  name: string
  code: string
  rarity: string
  color: string
  price: number | null
  resistance: number
  instability: number
}
export interface OreRow {
  id: string
  label: string
  color: string
}
export type Metric = 'price' | 'resistance' | 'instability'
export type State = 'loading' | 'ready' | 'flat'

export const METRICS: Metric[] = ['price', 'resistance', 'instability']
export const MAX_H = 2.4
export const SANS = 'system-ui'
export const MIN_H = 0.12

// prices span five orders of magnitude (a gem sells for millions), so they use a log scale from the cheapest;
// resistance (percent) and instability are linear from the lowest
export const share = (m: Metric, v: number | null, max: number, min: number) => {
  if (v == null || max <= min) return 0
  if (m === 'price') return v > 0 ? (Math.log10(v) - Math.log10(min) + 0.3) / (Math.log10(max) - Math.log10(min) + 0.3) : 0
  // resistance and instability can be negative (an ore that eases the rock): drawn from the lowest
  return (v - min) / (max - min)
}
export const valueOf = (b: OreBar, m: Metric) => (m === 'price' ? b.price : m === 'resistance' ? b.resistance : b.instability)
