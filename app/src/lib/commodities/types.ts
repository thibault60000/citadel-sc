import type { AcquisitionTable } from '../wikelo/types'

// what a commodity's own sheet adds to the trade data
export interface CommodityInfo {
  slug: string
  image: string | null
  // white in-game glyph
  icon?: string | null
  type: string | null
  description: string | null
  // mine, harvest, buy... -> yes / no
  flags: { key: string; value: string }[]
  // harvesting and mining tables (bodies, spawn chance); trade tables live in the trade data
  where: AcquisitionTable[]
}
