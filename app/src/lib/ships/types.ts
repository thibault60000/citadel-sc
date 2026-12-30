import type { ShipCrossCheck } from './crosscheck'

export interface LoadoutItem {
  name: string
  // tags its port asks of a part (a Vanguard nose gun must carry VanguardNose)
  need?: string[]
  size: number | null
  grade: string | null
  // military, civilian, industrial, stealth, competition
  class: string | null
  count: number
  // per gun, burst
  dps?: number | null
  // game item uuid, to tell namesakes apart (an Idris M gun and the shop one)
  uuid?: string | null
  // a bomb rather than a missile
  bomb?: boolean
}

export interface ShipShop {
  place: string
  system: string
  price: number
}

export interface Ship {
  slug: string
  name: string
  // in-game English name, as wikelo contracts and the game files use it
  nameEn: string
  manufacturer: string | null
  makerCode: string | null
  career: string | null
  role: string | null
  size: number | null
  kind: 'ship' | 'ground' | 'gravlev'
  status: string | null
  // sold but not in the game, built from FleetYards (concepts.ts) with no game figures
  concept?: {
    store: string | null
    sales: string | null
    gallery: string[]
    // loaners the site has no sheet for, by name
    loanerNames: string[]
  }
  // the game's class name (AEGS_Avenger_Titan), which the cross-check readings join on
  className?: string | null
  // null when no independent reading has this ship
  crossCheck?: ShipCrossCheck | null
  // game version the figures were read from, when known
  gameBuild?: string
  // fields the game data lacked, with the source each was taken from
  filled?: Partial<Record<'images' | 'speed' | 'buy' | 'dims', string>>
  wikelo: boolean
  msrp: number | null
  description: string | null
  images: string[]
  dims: { length: number; beam: number; height: number } | null
  mass: number | null
  // weapon: gunner seats
  crew: { min: number | null; max: number | null; weapon?: number | null }
  cargo: number | null
  // mining ships' ore hold, SCU
  ore?: number | null
  // mining pods the ore hold is split into
  orePods?: number
  // tankers' external fuel tanks, SCU each
  fuelPods?: { count: number; each: number | null; name: string | null }
  // as the game files lay them out, identical ones merged
  hold?: HoldGrid[]
  // personal storage, micro SCU
  storage: number | null
  // m/s, and seconds to reach or leave each top speed; SCM is the combat mode, max the NAV mode
  speed: {
    scm: number | null
    max: number | null
    boost: number | null
    toScm: number | null
    boostBack?: number | null
    toMax?: number | null
    scmToZero?: number | null
    maxToZero?: number | null
  } | null
  // stock power grid: pips the plants make, default draw per system (game groups WeaponGun, Shield,
  // FlightController…), and total draw in SCM (shields on) and NAV (shields off, quantum drive on)
  power?: { gen: number | null; systems: Record<string, number>; scm: number | null; nav: number | null } | null
  agility: { pitch: number; yaw: number; roll: number } | null
  quantum: { speed: number | null; range: number | null; spool: number | null; fuel: number | null } | null
  fuel: number | null
  hull: number | null
  // physical / energy / distortion: the share of a hit the armor lets through to the hull while it stands;
  // deflect: the per-projectile damage below which a hit is stopped when the armor is whole (4.7+);
  // resist: how much a hit wears the armor itself (above 1: that damage type eats it faster)
  armor: {
    hp: number | null
    physical: number | null
    energy: number | null
    distortion: number | null
    deflect?: { physical: number | null; energy: number | null }
    resist?: { physical: number | null; energy: number | null }
  } | null
  // full: seconds to refill from empty
  shield: { hp: number | null; regen: number | null; faces: string | null; full?: number | null } | null
  // em at rest (SCM, shields up) and at full power (NAV, quantum drive on), cs: radar cross section
  signature: { ir: number | null; em: number | null; emIdle?: number | null; cs?: number | null } | null
  dps: { pilot: number | null; turret: number | null; alpha: number | null; missiles: number | null }
  // pdc: point defence turrets, run by the ship
  turrets: { manned: number; remote: number; pdc?: number }
  weapons: LoadoutItem[]
  missiles: LoadoutItem[]
  countermeasures: number
  // the ship's game tags (AEGS_Vanguard_Base); some parts are reserved to ships carrying them
  portTags?: string[]
  // launcher capacity for flares and chaff, when the game says
  decoys?: number | null
  noise?: number | null
  // full restock from a service bay with the stock loadout, in µSCU as the game files give them: per gun size the
  // rounds and their magazine volume, then decoy and noise volume. Energy guns need none; older snapshots lack it
  resupply?: { ammo: { size: number; rounds: number; uscu: number }[]; decoy?: number; noise?: number }
  components: { type: string; items: LoadoutItem[] }[]
  utility: LoadoutItem[]
  buy: ShipShop[]
  rent: ShipShop[]
  // minutes, and the aUEC price to expedite
  insurance: { claim: number | null; expedite: number | null; cost?: number | null } | null
  // alpha patch it came with (4.4.0) and how the pledge store sells it
  release?: { patch: string | null; pledge: 'always' | 'limited' | 'promo' | 'gone' | null }
  // ships lent with the pledge while this one is not flyable (slugs)
  loaners?: string[]
  // life on board and carrying capacity; older snapshots lack it
  features?: {
    beds: number
    // best medical bed on board: T1 (respawn point), T2, T3
    medical: string | null
    medicalBeds: number
    medicalTiers?: Partial<Record<'T1' | 'T2' | 'T3', number>>
    // seats with controls, ejection seats, escape pods
    stations?: number
    ejection?: number
    pods?: number
    // weapon racks, with the rifle and pistol slots they hold
    racks?: { count: number; rifle: number; pistol: number } | null
    garage: boolean
    hangar: boolean
    // biggest internal cargo grid, metres
    bay: { length: number; width: number; height: number } | null
  }
}

// in SCU cubes (1.25 m). box is the biggest crate allowed (null for no limit), ext an outside grid (open deck, tractor
// beam loading), n how many identical ones, names the game port of each without its hardpoint_ prefix
// (cargogrid_rear_left), a rough hint of where it sits
export interface HoldGrid {
  w: number
  h: number
  l: number
  box: number | null
  ext?: boolean
  n: number
  names?: string[]
}
