import type { Pos } from '../play/types'
import type { PlaceKind, Services } from '../starmap/types'

// resolved on the server so the cart works on its own in the browser
export interface CartOffer {
  // `<system>/<place slug>`, one stop of the run shared by everything sold there
  at: string
  name: string
  system: string
  pos: Pos
  href: string | null
  price: number
  shop?: string
}

// trade is a commodity load bought at one terminal and sold at another (a /routes route), its qty in SCU
export type CartKind = 'ship' | 'gear' | 'mining' | 'item' | 'component' | 'trade'

export interface CartLine {
  // `<kind>:<slug>`
  key: string
  kind: CartKind
  name: string
  href: string
  image: string | null
  qty: number
  offers: CartOffer[]
  // null lets the planner choose
  pin: string | null
  // for an upgrade part, the ship it is bought for and its page
  for?: string
  forHref?: string
  // where a trade load is sold (price per SCU), after every purchase of the run
  sell?: CartOffer
}

// a trade load counts as one article, whatever its SCU
export const articles = (lines: CartLine[]) => lines.reduce((n, l) => n + (l.kind === 'trade' ? 1 : l.qty), 0)

// what a page hands to its cart buttons
export type CartItem = Omit<CartLine, 'qty' | 'pin'>

// star map data for the route view
export interface MapBody {
  slug: string
  name: string
  kind: 'planet' | 'moon'
  parent: string | null
  angle: number
  ring: number
  image: string | null
}
export interface MapPlace {
  slug: string
  name: string
  kind: PlaceKind
  // planet or moon it belongs to, null for gateways and lone stations
  body: string | null
  where: string
  // Lagrange point of its planet (1 to 5), null elsewhere
  lp: number | null
  gate: string | null
  services: (keyof Services)[]
}
export interface MapSystem {
  slug: string
  name: string
  color: string
  bodies: MapBody[]
  places: MapPlace[]
}

export interface CartStart {
  id: string
  label: string
  group: string
  pos: Pos
}
