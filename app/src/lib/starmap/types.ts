// belt: an asteroid field (belts, rings, lagrange points, deep space), site: a mining site of its own (the Hathor caves)
export type BodyKind = 'star' | 'planet' | 'moon' | 'belt' | 'site'
export type PlaceKind = 'city' | 'station' | 'outpost'

export interface Body {
  slug: string
  name: string
  system: string
  kind: BodyKind
  parent: string | null
  description: string | null
  image: string | null
  // position on the system sketch, from the official starmap (angle in degrees, distance rank)
  angle: number
  ring: number
  ores: { slug: string; name: string; rarity: string; methods: string[] }[]
  // other names the datasets use for it ("Lagrange B", "Pyro Deep Space Asteroids", a facility on its ground)
  aliases?: string[]
}

export interface Services {
  hab: boolean
  refinery: boolean
  cargo: boolean
  clinic: boolean
  food: boolean
  shops: boolean
  refuel: boolean
  repair: boolean
  trade: boolean
  freight: boolean
  armistice: boolean
}

export interface Place {
  slug: string
  name: string
  kind: PlaceKind
  system: string
  // planet or moon it belongs to (lagrange stations hang on their planet)
  body: string | null
  where: string
  description: string | null
  image: string | null
  services: Services
  pads: string[]
  claim: 'none' | 'small' | 'large' | 'capital'
  /** only what is marked true is known, the rest is not a no */
  unsure?: boolean
  /** has a Guild Hall, with the boards of every guild */
  guildHall?: boolean
  home: boolean
  shipShop: { name: string; ships: { slug: string; name: string; price: number }[] } | null
  rentals: boolean
  shops: string[]
  gear: number
  // other names the datasets use for it ("Green Imperial Housing Exchange", "PYR3 L1", "August Dunlow Spaceport")
  aliases?: string[]
}

export interface StarSystem {
  slug: string
  name: string
  live: boolean
  description: string | null
  color: string
}

export interface StarmapFile {
  systems: StarSystem[]
  bodies: Body[]
  places: Place[]
}
