export type CraftKind =
  | 'helmet'
  | 'core'
  | 'arms'
  | 'legs'
  | 'backpack'
  | 'undersuit'
  | 'weapon'
  | 'magazine'
  | 'ship-weapon'
  | 'power'
  | 'cooler'
  | 'shield'
  | 'quantum'
  | 'radar'
  | 'mining'
  | 'other'

export type CraftUnit = 'SCU' | 'unit'

export interface CraftCost {
  // Frame, Barrel...
  slot: string
  material: string
  // SCU for bulk materials, a count of pieces for gems and creature parts
  quantity: number
  unit: CraftUnit
  minQuality: number
  // multiplier at quality 0 and 1000
  effects: { stat: string; low: number; high: number }[]
}

export interface CraftMission {
  id: string
  title: string
  contractor: string | null
  type: string
  tags: string[]
  reward: number | null
}

export interface Blueprint {
  slug: string
  name: string
  nameFr: string | null
  kind: CraftKind
  manufacturer: string | null
  size: number | null
  grade: number | null
  image: string | null
  description: string | null
  seconds: number
  costs: CraftCost[]
  stats: { label: string; value: number; unit: string }[]
  // as many as found in the contract list
  missions: CraftMission[]
  missionCount: number
  rep: { faction: string; rank: string; points: number } | null
  // a named variant without sources takes the base blueprint's
  baseOf: string | null
  // the armour or gun made, or the ship part (/components)
  gearSlug: string | null
  partSlug?: string | null
  // for a magazine or battery, the gun it goes in (/gear)
  weaponSlug?: string | null
  setSlug: string | null
  shops: { place: string; price: number }[]
}

export type MaterialSource = 'ship' | 'ground' | 'fps' | 'event' | 'buy' | 'loot' | 'refine'

export interface CraftMaterial {
  slug: string
  name: string
  nameFr: string
  rarity: string | null
  sources: MaterialSource[]
  oreSlug: string | null
  commoditySlug: string | null
  buy: { place: string; system: string; price: number } | null
  spots: { location: string; system: string; chance: number }[]
  note: string | null
  link: { href: string; label: string } | null
  usedBy: number
  // added by src/lib/data/crafting.ts when it loads the snapshot
  image?: string | null
}

export interface CraftingFile {
  version: string
  blueprints: Blueprint[]
  materials: CraftMaterial[]
}
