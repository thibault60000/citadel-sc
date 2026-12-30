export type Piece = 'helmet' | 'core' | 'arms' | 'legs' | 'backpack' | 'undersuit'

export interface GearShop {
  place: string
  system: string
  price: number
  // when the price was last reported, unix seconds
  seen?: number
}

export interface Gear {
  slug: string
  uuid: string
  name: string
  nameFr: string | null
  kind: 'armor' | 'weapon'
  piece: Piece | null
  // light, medium, heavy for armour; weapon size class for guns
  weight: string | null
  // armour set or weapon model, variants share it
  family: string
  variant: string | null
  rarity: string | null
  manufacturer: string | null
  image: string | null
  thumb: string | null
  lootable: boolean
  craftable: boolean
  event: string[]
  shops: GearShop[]
  // french "label: value" lines from the game description
  stats: { label: string; value: string }[]
  description: string | null
  // capacity: personal storage, micro SCU
  armor: { reduction: number | null; tempMin: number | null; tempMax: number | null; radiation: number | null; capacity: number | null } | null
  weapon: {
    type: string | null
    class: string | null
    magazine: number | null
    rpm: number | null
    // effective range in metres (the far end of "10-20 m"), and as the game writes it
    range: number | null
    rangeText?: string | null
    // per trigger pull: every pellet of a shotgun blast together
    damage: number | null
    pellets: number | null
    // null for launchers, railguns and charged shots: their damage per shot says more
    dps: number | null
    attachments: string | null
  } | null
  // contracts that can hand out its blueprint
  blueprintFrom: { id: string; title: string }[]
  // where it drops, in french, from community loot guides
  loot: string | null
}
