// pledge store promotions (data-snapshot/promos.json). The store gives no calendar, so a promotion starts the first
// day it is seen and ends the first day it is gone

export type PromoKind = 'ship' | 'upgrade' | 'pack' | 'package' | 'paint' | 'addon' | 'gear'

export interface Promo {
  // `<sku>@<day first seen>`, so the same item on sale twice gives two entries
  id: string
  sku: string
  // the store's name ("Constellation Mk V Centaurus"), English like the game
  name: string
  kind: PromoKind
  warbond: boolean
  // dollars, taxes not included
  price: number
  // the regular price when the store shows it (a discount, or the same item sold without warbond)
  base: number | null
  percent: number | null
  // a path of the store, "/pledge/Standalone-Ships/…"
  url: string
  // the store's picture of the offer (missing on entries scanned before it was kept)
  image?: string | null
  // ISO instants of the scans
  start: string
  // false for what was already on sale at the very first scan, whose true start is earlier
  startExact: boolean
  end: string | null
  lastSeen: string
}

export interface PromosFile {
  // the first scan, where the history begins
  since: string | null
  updatedAt: string | null
  // how many items the last scan saw, to refuse a scan that lost most of the store
  scanned: number
  // kinds the scans cover; an item of a kind added later was already on sale before its first scan
  tracked?: PromoKind[]
  promos: Promo[]
}

export type PromoStatus = 'live' | 'ended'

// the store's upgrade price list (data-snapshot/upgrades.json), per ship name the regular and warbond prices
export interface UpgradePrice {
  name: string
  std: number | null
  wb: number | null
}

// ECB reference rate for one dollar in euros, and the day it was set
export interface EuroRate {
  rate: number
  date: string
}

export interface UpgradesFile {
  updatedAt: string | null
  // for prices shown in euros in the euro languages; none before the first scan that read it
  eur?: EuroRate | null
  ships: UpgradePrice[]
}

// store ships with lifetime insurance (data-snapshot/store-lti.json, from the same scans), the start of a CCU chain
// that keeps LTI all the way up. One entry per store item; those that left stay with their last day
export interface LtiOffer {
  sku: string
  // the store item ("Constellation Mk V Centaurus", or a pack's name) and the ship it holds, English like the game
  name: string
  ship: string
  // 'ship' for a standalone pledge, 'pack' for a pack or package holding the ship
  kind: 'ship' | 'pack'
  warbond: boolean
  // dollars, taxes not included
  price: number
  url: string
  // seen by the last scan
  live: boolean
  // ISO instant of the last scan that saw it
  lastSeen: string
}

export interface LtiFile {
  updatedAt: string | null
  offers: LtiOffer[]
}
