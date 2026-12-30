import { salvageGear } from '../data'
import type { SalvageHead, SalvageModule, TractorBeam } from './gear-types'

export const salvageHref = (slug: string) => `/salvage/gear#${slug}`

export const salvageList = (): (SalvageHead | TractorBeam | SalvageModule)[] => {
  const g = salvageGear()
  return [...g.heads, ...g.beams, ...g.modules]
}

// newtons to kN, rounded like the game's tooltips (2 250 kN)
export const kilonewtons = (n: number | null | undefined) => (n == null ? null : Math.round(n / 1000))

// multiplier vs the standard head, as a percentage (0.6 -> 60)
export const pct = (m: number | null | undefined) => (m == null ? null : Math.round(m * 100))
