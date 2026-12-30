import type { MissionTag } from '../missions/types'

// the session planner ("I have two hours at Lorville, what do I play?"). The server computes everything the
// browser needs into a PlayCatalog, then the engine runs client side

// ------------------------------------------------------------ components --

export type ComponentType = 'shield' | 'power' | 'cooler' | 'quantum'
export type ComponentClass = 'military' | 'civilian' | 'industrial' | 'stealth' | 'competition'

export interface ComponentShop {
  place: string
  // terminal label, "Dumper's Depot - Area 18"
  shop: string | null
  system: string
  planet: string | null
  moon: string | null
  price: number
  // when the price was last reported, unix seconds
  seen?: number
}

// what a ship slot takes (the four components, the radar, guns on weapon mounts, and missiles, bombs and
// torpedoes on racks)
export type PartType = ComponentType | 'radar' | 'gun' | 'missile'

// a missile, a torpedo (the big sizes), a bomb, or a ground vehicle's missile
export type OrdnanceKind = 'missile' | 'torpedo' | 'bomb' | 'ground'

// the numbers that tell two parts apart, from the game files
export interface PartStats {
  // shield: hit points and regeneration per second, seconds before regenerating after a hit (delay) and after
  // going down (down), share of ballistic damage it absorbs (absorb, 0 to 1: the rest goes through)
  hp?: number
  regen?: number
  delay?: number
  down?: number
  absorb?: number
  // power plant: power segments produced
  segments?: number
  // cooler: coolant segments produced
  coolant?: number
  // quantum drive: cruise speed in Mm/s, spool time in seconds, fuel per Gm
  qSpeed?: number
  qSpool?: number
  qFuel?: number
  // mining head: laser power at full throttle, extraction power, optimal range in metres, module slots, and its signed
  // modifiers on the rock in percent (resistance -25 = the rock resists 25 % less)
  mPower?: number
  mExtract?: number
  mRange?: number
  mModules?: number
  mResist?: number
  mInstab?: number
  mWindow?: number
  // salvage: tractor beam pull in kN, reach and widest angle (range in metres, angle in degrees), seconds before the
  // tether breaks; scraper module: stripping speed, beam radius and recovered material, in percent of a bare head
  sForce?: number
  sRange?: number
  sAngle?: number
  sTether?: number
  sSpeed?: number
  sRadius?: number
  sEff?: number
  // gun: damage per second, per shot, range in metres, kind ("Ballistic Cannon")
  dps?: number
  alpha?: number
  // one projectile's damage (a pellet of a scattergun), the pellets of a shot, the armor depth it goes through (m)
  hit?: number
  pellets?: number
  pen?: number
  range?: number
  damage?: string
  // radar: aim assist range in metres (where it starts, how far it reaches)
  aimMin?: number
  aimMax?: number
  // missile, torpedo or bomb: its kind, its damage, what it locks on (« IR », « EM », « CS »: heat, emissions, cross
  // section), the time to lock in seconds, the farthest lock in metres, its top speed in m/s and its blast radius in metres
  ord?: OrdnanceKind
  oDmg?: number
  oSignal?: string
  oLock?: number
  oLockRange?: number
  oSpeed?: number
  oRadius?: number
  // signatures and durability, every part
  em?: number
  ir?: number
  health?: number
}

export interface ShipComponent {
  slug: string
  // the game's name, plus the type for a gun named by its model only ("Liberator Rocket Pod")
  name: string
  // the other names it goes by ("Singe-1"), so links by name still find it
  aka?: string[]
  type: PartType
  size: number
  // guns have no grade nor class
  grade: string | null
  class: ComponentClass | null
  maker: string | null
  uuid?: string | null
  // a render of the part, hidden behind /img once loaded
  image?: string | null
  stats?: PartStats
  // game tags, what a port asks of its part and what this part asks of the ship and port (the Vanguard's GVSR
  // repeater only fits the Vanguard's nose, tags AEGS_Vanguard_Base + VanguardNose). Absent when nothing special
  tags?: string[]
  req?: string[]
  shops: ComponentShop[]
}

export interface ComponentsFile {
  components: ShipComponent[]
  // turrets a ship page lets the player add (lib/ships/builder.ts), by game uuid, with where they are sold
  mounts?: Record<string, ComponentShop[]>
}

// -------------------------------------------------------------- catalog --

// where something sits, as slugs: planet "hurston", moon "aberdeen"; places with no planet stand alone
export interface Pos {
  system: string
  planet?: string | null
  moon?: string | null
  place?: string | null
}

// a named place of the catalogue, which spots point to by key
export interface Point {
  name: string
  system: string
  pos: Pos
  href: string | null
}

export interface Spot {
  at: string
  price: number
  shop?: string
}

export interface Start {
  key: string
  label: string
  // body it hangs on (moon or planet), and the planet it belongs to, for grouping in the picker
  where: string
  planet: string
  system: string
  pos: Pos
  kind: 'city' | 'station' | 'gateway'
  home: boolean
  // the place used as the starting point (the planet's city or best equipped station), and how many places the zone holds
  hub?: string
  count?: number
  // what the place offers a player about to start
  rentals: boolean
  shipShop: boolean
  shops: boolean
  refinery: boolean
}

export interface PlaySystem {
  name: string
  color: string
}

export interface StockPart {
  type: ComponentType
  name: string
  size: number
  grade: string | null
  cls: ComponentClass | null
  count: number
}

export interface PlayShip {
  slug: string
  name: string
  href: string
  image: string | null
  size: number | null
  cargo: number
  crew: number
  career: string | null
  role: string | null
  parts: StockPart[]
  rent: Spot[]
  buy: Spot[]
}

// components sold in game, only the best per type, size and class
export interface PlayPart {
  name: string
  type: ComponentType
  size: number
  grade: string
  cls: ComponentClass
  shops: Spot[]
}

export interface ShipNeed {
  // what the ship must have; a listed slug always fits
  cargo?: number
  careers?: string[]
  role?: string
  slugs?: string[]
  // any ship that flies you there
  any?: boolean
  // editorial picks, best first, recommended when the hangar has nothing that fits
  picks: string[]
  // upgrade classes by preference (military parts are not sold, they come from loot and crafting),
  // on these parts, most useful first
  cls: ComponentClass[]
  parts: ComponentType[]
  note?: string
}

export interface PlayMission {
  id: string
  title: string
  // in-game English name, kept as a tooltip
  titleEn?: string
  href: string
  minutes: number
  reward: number | null
  // cargo the contract hands you, in SCU
  scu: number
  // read on the server to pick the missions of an activity, left out of what the browser gets
  tags?: MissionTag[]
  systems: string[]
  illegal?: boolean
  // 1 very easy … 6 extreme, 0 unknown
  level: number
  // event contracts
  points?: number
  required?: number
  badge?: string
  why?: string
  split?: boolean
}

export interface KitItem {
  name: string
  what: string
  href: string | null
  price: number | null
  shops: Spot[]
}

export interface Extra {
  title: string
  text: string
  href: string | null
}

export interface Loop {
  label: string
  // the first run, from where the player stands
  minutes: number
  // each later run flies back empty, then loads, flies and unloads again
  again: number
  // full runs before the pickup stock or the drop demand runs dry (they refill slowly)
  trips: number
  reward: number
  cost: number
  href: string | null
}

export type Group = 'event' | 'money' | 'combat' | 'farm'

export interface PlayActivity {
  id: string
  group: Group
  // an icon name from the site sprite
  icon: string
  label: string
  pitch: string
  // below this the activity is not worth starting
  minMinutes: number
  // per run, on top of the contract time: accept, reach the area, hand in
  overhead: number
  missions: PlayMission[]
  need: ShipNeed
  kit: KitItem[]
  // the kit is bought before leaving (fps gear, hand mining), otherwise it is upgrade advice
  buyKit: boolean
  extras: Extra[]
  // activities without contracts (trade): best loops per "start|hold" key, see LOOP_HOLDS
  loops?: Record<string, Loop[]>
  steps: string[]
  tips: string[]
  links: { href: string; label: string }[]
  event?: { name: string; href: string; until: string; cap: number; tiers: number[] }
  mode?: 'missions' | 'loop' | 'loadout' | 'free'
}

export interface PlayGroup {
  id: Group
  icon: string
  label: string
  pitch: string
  note: string | null
}

export interface PlayCatalog {
  points: Record<string, Point>
  systems: PlaySystem[]
  starts: Start[]
  ships: PlayShip[]
  parts: PlayPart[]
  groups: PlayGroup[]
  activities: PlayActivity[]
}
