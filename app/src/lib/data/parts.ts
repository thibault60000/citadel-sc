import type { PortBay, PortMount, PortPart, PortTurret, ShipPort, ShipPortsFile, ShipRig } from '../ships/ports'
import type { ComponentShop, ComponentsFile, ShipComponent } from '../play/types'
import type { Ship } from '../ships/types'
import { WRONG_PART_PICTURE, isPartRender } from '../play/part-pictures'
import { resupply, supplyPrice, type PriceBook, type Resupply, type SupplyPrice } from '../ships/resupply'
import { imageOrigin } from '../images/registry'
import { fill, snapshot } from './snapshot'
import { commodity } from './trade'

// ship ports

// ports per ship and sub type per part, as the game lays them out
const portsFile = () => snapshot<ShipPortsFile>('ship-ports.json', { etag: null, itemsEtag: null, ships: {}, parts: {} })
export function shipPorts(className: string | null | undefined): ShipPort[] {
  if (!className) return []
  return portsFile().ships[className.toLowerCase()] ?? []
}
// false when the snapshot is missing or empty; then no part may be refused for lack of data
export const hasPortData = (): boolean => Object.keys(portsFile().parts).length > 0
export const portPart = (uuid: string | null | undefined): PortPart | undefined => (uuid ? portsFile().parts[uuid] : undefined)
// gimbal, turret or rack holding a gun or missile; shipRig gives the ship's power rules and fixed parts
export const portMount = (uuid: string): PortMount | undefined => portsFile().mounts?.[uuid]
export const shipRig = (className: string | null | undefined): ShipRig | undefined => (className ? portsFile().rigs?.[className.toLowerCase()] : undefined)
// hull ports that take a turret the ship leaves the factory without
export const shipBays = (className: string | null | undefined): PortBay[] => (className ? (portsFile().bays?.[className.toLowerCase()] ?? []) : [])
export const portTurret = (uuid: string): PortTurret | undefined => portsFile().turrets?.[uuid]
// cheapest first
export const turretShops = (uuid: string): ComponentShop[] => components().mounts?.[uuid] ?? []

// components

const partWord = (n: string) => n.toLowerCase().split(/[^a-z0-9]+/)[0]

export function components(): ComponentsFile {
  return snapshot<ComponentsFile>('components.json', { components: [] }, (f) => {
    // drop pictures of something else but keep a render of the part itself
    for (const c of f.components) if (WRONG_PART_PICTURE.has(c.slug) && !isPartRender(c.image && imageOrigin(c.image))) c.image = null
    for (const c of f.components) {
      if (c.image) continue
      const kin = WRONG_PART_PICTURE.has(c.slug)
        ? f.components.find((x) => x.image && x !== c && x.type === c.type && x.maker === c.maker && partWord(x.name) === partWord(c.name))
        : undefined
      c.image = kin?.image ?? fill('component', c.slug)
    }
    return f
  })
}

// the game files hold copies of some parts (a ship's own, with its own uuid: « Serac » of the 890 Jump) with the same
// name, size and figures as the one sold. The ship builder reads them by uuid; lists, search and the comparator show
// one of each, preferring the one sold or with a known maker. Copies whose figures differ stay apart
let partTwins: Map<string, string> | null = null
function twinsOfParts(): Map<string, string> {
  if (partTwins) return partTwins
  const all = components().components
  const key = (c: ShipComponent) => `${c.type}|${c.name.toLowerCase().replace(/[^a-z0-9]/g, '')}|${c.size}`
  const same = (c: ShipComponent) => JSON.stringify([c.class, c.grade, c.stats ?? null])
  const rank = (c: ShipComponent) => (c.shops.length ? 4 : 0) + (c.maker && c.maker !== 'Unknown' ? 2 : 0) + (c.image ? 1 : 0)
  const groups = new Map<string, ShipComponent[]>()
  for (const c of all) groups.set(`${key(c)}|${same(c)}`, [...(groups.get(`${key(c)}|${same(c)}`) ?? []), c])
  partTwins = new Map()
  for (const set of groups.values()) {
    if (set.length < 2) continue
    const [head, ...rest] = [...set].sort((a, b) => rank(b) - rank(a))
    // a copy with its own shops is not a double
    for (const c of rest) if (!c.shops.length) partTwins.set(c.slug, head.slug)
  }
  return partTwins
}

// the sheet showing this part: itself, or the one it copies
export const partSlugOf = (slug: string) => twinsOfParts().get(slug) ?? slug

export function listedParts(): ShipComponent[] {
  const twins = twinsOfParts()
  return components().components.filter((c) => !twins.has(c.slug))
}

// service bays

// supply prices at the commodity terminals (lib/ships/resupply.ts)
let supplyBook: PriceBook | null = null
export function supplyPrices(): PriceBook {
  if (supplyBook) return supplyBook
  const of = (slug: string) => supplyPrice(slug, commodity(slug)?.buy ?? [])
  const ammo: PriceBook['ammo'] = {}
  for (let size = 1; size <= 12; size += 1) {
    const p = of(`ship-ammunition-size-${size}`)
    if (p) ammo[size] = p
  }
  supplyBook = {
    hydrogen: of('hydrogen-fuel'),
    quantum: of('quantum-fuel'),
    decoy: of('ship-decoy-countermeasures'),
    noise: of('ship-noise-countermeasures'),
    rmc: of('recycled-material-composite'),
    ammo,
  }
  return supplyBook
}
// missiles are bought one by one, at the cheapest shop
let missilePrices: Map<string, SupplyPrice> | null = null
/** @public used by the data repo (la-citadelle-donnees) */
export function missilePrice(uuid: string | null): SupplyPrice | null {
  if (!missilePrices) {
    missilePrices = new Map()
    for (const c of components().components) {
      if (c.type !== 'missile' || !c.uuid) continue
      const p = supplyPrice(c.slug, c.shops ?? [], { basis: 'min', href: `/components/${c.slug}` })
      if (p) missilePrices.set(c.uuid, p)
    }
  }
  return uuid ? (missilePrices.get(uuid) ?? null) : null
}
export const shipResupply = (s: Ship): Resupply | null => resupply(s, supplyPrices(), missilePrice)
