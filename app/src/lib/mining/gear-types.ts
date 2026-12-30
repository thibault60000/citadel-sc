// mining equipment (laser heads, modules, gadgets, vehicles, ore pods, hand tools)
// every modifier is a signed percentage applied to the rock or the laser, as the game shows it:
//   resistance -30 = the rock resists 30% less (easier), instability -35 = the charge wobbles 35% less (safer)
//   optimalWindow +40 = green band 40% wider, optimalRate +20 = fills 20% faster once in the band
//   shatter -30 = 30% less shatter damage, inert -30 = 30% less inert material in the haul
//   overcharge -60 = the catastrophic (red) charge fills 60% slower, cluster +30 = 30% more fragments grouped
// null = the item does not touch that stat

export interface MiningShop {
  // shop terminal, e.g. "Refinery Shop - Ruin Station"
  name: string
  system: string | null
  // aUEC
  price: number
}

export interface MiningLaser {
  slug: string
  name: string
  // 0 = ground vehicle head (ROC, ATLS GEO), 1 = Prospector / Golem, 2 = MOLE
  size: number
  manufacturer: string | null
  image: string | null
  // mining laser power at minimum and full throttle (size 0 heads use a much smaller scale)
  powerMin: number | null
  powerMax: number | null
  // extraction laser power (size 0 heads: extraction throughput in cSCU/s)
  extractPower: number | null
  // metres
  optimalRange: number | null
  maxRange: number | null
  resistance: number | null
  instability: number | null
  optimalWindow: number | null
  optimalRate: number | null
  shatter: number | null
  inert: number | null
  moduleSlots: number
  // cheapest known shop price, aUEC
  price: number | null
  shops: MiningShop[]
}

export interface MiningModule {
  slug: string
  name: string
  // active modules are triggered by hand, last `duration` seconds and burn one of `uses` charges
  kind: 'active' | 'passive'
  manufacturer: string | null
  image: string | null
  // mining laser power change, % (+35 = the laser runs at 135%)
  power: number | null
  // extraction laser power change, % (-15 = extraction at 85%)
  extractPower: number | null
  resistance: number | null
  instability: number | null
  optimalWindow: number | null
  optimalRate: number | null
  shatter: number | null
  inert: number | null
  overcharge: number | null
  uses: number | null
  // seconds
  duration: number | null
  price: number | null
  shops: MiningShop[]
}

// gadgets are stuck on the rock and modify it for every laser hitting it
export interface MiningGadget {
  slug: string
  name: string
  manufacturer: string | null
  image: string | null
  resistance: number | null
  instability: number | null
  optimalWindow: number | null
  optimalRate: number | null
  shatter: number | null
  cluster: number | null
  price: number | null
  shops: MiningShop[]
}

export interface MiningVehicle {
  // slug in data-snapshot/ships.json
  slug: string
  name: string
  // laser hardpoints: size, how many, the laser fitted at purchase (slug in lasers, and its name)
  heads: { size: number; count: number; stock: string | null; stockName: string | null }[]
  // ore hold, SCU
  cargo: number | null
  methods: ('ship' | 'ground' | 'fps')[]
  // cheapest in game purchase, aUEC
  price: number | null
}

export interface MiningHandTool {
  slug: string
  name: string
  image: string | null
  notes: string | null
  price: number | null
  shops: MiningShop[]
}

// an ore pod (cuve à minerai), the container the extraction beam fills, clipped on a mining vehicle's hull
export interface MiningPod {
  slug: string
  name: string
  manufacturer: string | null
  image: string | null
  // SCU of ore it holds (the ATLS GEO resource pod: 0.1)
  capacity: number
  // item size of the pod slot
  size: number
  // kg, and hit points of the pod itself
  mass: number | null
  health: number | null
  // a blueprint exists for the fabricator
  craftable: boolean
  // vehicles whose pod slots take it, how many slots, and whether it comes fitted from the factory
  vehicles: { slug: string; count: number; stock: boolean }[]
  price: number | null
  shops: MiningShop[]
}

// armour and backpacks the game describes as made for miners (or for carrying ore), by piece names in gear.json
export interface MiningWear {
  // gear.json family ("Aril"), and the pieces the description was found on
  family: string
  pieces: string[]
}

export interface MiningGearFile {
  version: string
  lasers: MiningLaser[]
  modules: MiningModule[]
  gadgets: MiningGadget[]
  vehicles: MiningVehicle[]
  handTools: MiningHandTool[]
  pods: MiningPod[]
  wear: MiningWear[]
}
