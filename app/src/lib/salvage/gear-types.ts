// salvage equipment (data-snapshot/salvage-gear.json)
import type { MiningShop } from '../mining/gear-types'

interface Sold {
  slug: string
  name: string
  manufacturer: string | null
  image: string | null
  // cheapest price, null when no shop sells it (loot, ship stock, craft)
  price: number | null
  shops: MiningShop[]
}

// scraper modules go in the head's slots
export interface SalvageHead extends Sold {
  size: number
  // module slots (a fixed one counts for 1)
  modules: number
  range: number | null
}

// any size, from a Cutlass S1 to a salvage frame S3
export interface TractorBeam extends Sold {
  size: number
  // peak pull, N
  force: number | null
  range: number | null
  fullStrength: number | null
  angle: number | null
  // seconds before the tether breaks
  tether: number | null
  craftable: boolean
}

// scrapers shape the stripping, the tractor module adds a beam
export interface SalvageModule extends Sold {
  kind: 'scraper' | 'tractor'
  // multipliers over the head's values for stripping speed, beam radius and share of material recovered
  speed: number | null
  radius: number | null
  efficiency: number | null
  craftable: boolean
}

export interface SalvageGearFile {
  version: string
  heads: SalvageHead[]
  beams: TractorBeam[]
  modules: SalvageModule[]
}
