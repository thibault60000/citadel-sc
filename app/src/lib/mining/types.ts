export type MiningMethod = 'ship' | 'ground' | 'fps'

export interface OreSpot {
  location: string
  system: string
  // moon, planet, belt, lagrange, cave...
  type: string
  method: MiningMethod
  // share of the rocks of that method holding this ore
  chance: number
  // ore share inside such a rock
  minPct: number
  maxPct: number
  // kinds of ground holding it, where the planet places its rocks by ground (Nyx I); `chance` is then an estimate
  ground?: string[]
}

export interface Ore {
  slug: string
  name: string
  nameEn: string
  rarity: string
  instability: number
  resistance: number
  density: number
  signature: number | null
  description: string | null
  methods: MiningMethod[]
  spots: OreSpot[]
  refineries: { name: string; system: string; bonus: number }[]
  // commodity slugs in trade.json for the raw ore and the refined material
  tradeRaw: string | null
  tradeRefined: string | null
}

// where a plant grows, in the words of the in-game journal
export type HarvestGround = 'forest' | 'wood' | 'metal' | 'water' | 'cold'

export interface Harvestable {
  name: string
  // chance: share of the plants found there, null when the files give none (Nyx I)
  locations: { location: string; system: string; chance: number | null; where?: HarvestGround }[]
}

export interface MiningFile {
  version: string
  ores: Ore[]
  // every refinery of the game (older snapshots lack it)
  refineries?: { name: string; system: string }[]
  harvestables: Harvestable[]
}
