export interface TradeSpot {
  terminal: string
  place: string
  system: string
  price: number
  // scu available (buy) or demand (sell), average when live is unknown
  scu: number | null
  // recent average price (price_*_avg), null when there is none
  avg?: number | null
  // inventory level reported with the price, 1 (empty) to 7 (full); a full terminal buys nothing more
  status?: number | null
  // unix seconds of the last report, to flag old prices
  seen?: number | null
  // a second reading, from other players, which confirms or questions this one
  check?: { price: number; at: number } | null
  // where it sits in the system, to guess travel time (older snapshots lack these)
  planet?: string | null
  moon?: string | null
  kind?: SpotKind
  // freight elevator or loading dock, so the cargo comes up next to the ship
  elevator?: boolean
  // the terminal loads and unloads the hold itself (stations and cities only)
  autoLoad?: boolean
  // biggest container the terminal hands out, in SCU
  maxBox?: number | null
}

export type SpotKind = 'station' | 'city' | 'outpost' | 'gateway'

export interface TradeCommodity {
  slug: string
  name: string
  nameEn: string
  raw: boolean
  refined: boolean
  harvestable: boolean
  code: string
  kind: string
  illegal: boolean
  mineral: boolean
  buy: TradeSpot[]
  sell: TradeSpot[]
}

export interface TradeRoute {
  commodity: string
  slug: string
  illegal?: boolean
  from: TradeSpot
  to: TradeSpot
  margin: number
  marginPct: number
  // aUEC for a full load capped by stock and demand, for a 96 SCU hold
  profit96: number
}

export interface TradeFile {
  // unix seconds; price ages are measured from it
  fetched?: number
  commodities: TradeCommodity[]
  routes: TradeRoute[]
}
