import type { Contract, ContractCategory, Item, WikeloCatalog } from '../wikelo/types'
import type { WikeloFrench } from '../missions/types'
import type { Ship } from '../ships/types'
import { fixFr } from '../text'
import { fill, isCrate, snapshot } from './snapshot'
import { oreImage } from './mining'
import { shipImage, ships } from './ships'

export function wikelo(): WikeloCatalog {
  return snapshot<WikeloCatalog>('wikelo.json', { contracts: [], items: {} }, (w) => {
    for (const it of Object.values(w.items)) {
      it.nameFr = fixFr(it.nameFr)
      // else the wiki's, the ore's capture ("Jaclium (Ore)"), or the ship a paint is for
      if (!it.image) it.image = fill('item', it.id) ?? oreImage(it.id) ?? paintShip(it.name)
      // an ore shown as its family's cargo crate gets the ore picture
      else if (isCrate(it.image)) it.image = oreImage(it.id) ?? it.image
    }
    return w
  })
}

export const CATEGORY_LABEL: Record<ContractCategory, string> = {
  vaisseaux: 'Vaisseaux',
  vehicules: 'Véhicules',
  armes: 'Armes',
  armures: 'Armures',
  monnaie: 'Faveurs',
  divers: 'Divers',
}

export function wikeloContract(id: string): Contract | undefined {
  return wikelo().contracts.find((c) => c.id === id)
}

export function item(id: string): Item | undefined {
  return wikelo().items[id]
}

export function itemUsage(id: string): { asks: Contract[]; gives: Contract[] } {
  const all = wikelo().contracts
  return {
    asks: all.filter((c) => c.orders.some((o) => o.id === id)),
    gives: all.filter((c) => c.rewards.some((r) => r.id === id)),
  }
}

export function rewardItem(c: Contract): Item | undefined {
  const main = c.rewards.find((r) => r.unit !== 'blueprint') ?? c.rewards[0]
  return main ? item(main.id) : undefined
}

// a trade read from the game files has no picture, hence the fallbacks
export function contractImage(c: Contract): string | null {
  if (c.image) return c.image
  const own = rewardItem(c)?.image
  if (own) return own
  const ship = rewardShip(c)
  return ship ? shipImage(ship) : null
}

// community french translation, keyed by english name
export function wikeloFrench(c: Contract): { title: string; text: string | null } | undefined {
  return snapshot<WikeloFrench>('wikelo-fr.json', {}, (all) => {
    for (const f of Object.values(all)) f.title = fixFr(f.title)
    return all
  })[c.name.toLowerCase().replace(/\.$/, '')]
}

export function itemName(id: string, fallback: string): string {
  return item(id)?.nameFr ?? namesFr()[fallback] ?? fallback
}

export function namesFr(): Record<string, string> {
  return snapshot<Record<string, string>>('names-fr.json', {}, (all) => Object.fromEntries(Object.entries(all).map(([k, v]) => [k, fixFr(v)])))
}

// a paint item ("ATLS Orange Line") shows the ship it is for
function paintShip(name: string): string | null {
  const s = ships()
    .filter((x) => x.images.length && name.startsWith(x.nameEn.split(' ').slice(1).join(' ') + ' '))
    .sort((a, b) => b.nameEn.length - a.nameEn.length)[0]
  return s?.images[0] ?? null
}

// Wikelo names the reward after the ship sold ("RSI Zeus Mk II CL") but gives its special version when the game has
// one ("RSI Zeus Mk II CL Wikelo Work Special")
export function rewardShip(c: Contract): Ship | undefined {
  const names = new Set(c.rewards.filter((r) => r.unit !== 'blueprint').map((r) => r.name))
  const bare = (n: string) => n.replace(/\s+Wikelo\b.*$/i, '').trim()
  return ships().find((s) => s.wikelo && names.has(bare(s.nameEn))) ?? ships().find((s) => names.has(s.nameEn))
}

// this hull or its Wikelo version; both names are compared without the Wikelo suffix (see rewardShip)
export function wikeloForShip(s: Ship): Contract[] {
  const bare = (n: string) => n.replace(/\s+Wikelo\b.*$/i, '').trim()
  return wikelo().contracts.filter((c) => c.rewards.some((r) => r.unit !== 'blueprint' && bare(r.name) === bare(s.nameEn)))
}
