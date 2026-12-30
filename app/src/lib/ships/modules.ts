// modular ships' types, labels and bay totals; the hand-kept ships are in modular-ships.ts and modular-notes.ts
import { msg } from '@/i18n/runtime'
import type { HoldGrid } from './types'

export type ModuleKind =
  | 'empty'
  | 'cargo'
  | 'ordnance'
  | 'medbay'
  | 'combat'
  | 'troops'
  | 'crew'
  | 'science'
  | 'fuel'
  | 'bio'
  | 'landing'
  | 'refinery'
  | 'telescope'
  | 'collider'
  | 'command'
  | 'build'
// what a module adds; shield counts generators, bed1 to bed3 are beds per tier
export type Figure = 'scu' | 'torpedoes' | 'missiles' | 'shield' | 'troopers' | 'reactors' | 'bed1' | 'bed2' | 'bed3'
export type Figures = Partial<Record<Figure, number>>

export interface BayFact {
  label: string
  value: string
}

// nothing set means the price is not known
export interface ModulePrice {
  // as written ("475 000 / 450 000")
  auec?: string
  where?: string
  // pledge store, dollars
  usd?: string
  // what two figures are for ("avant / arrière")
  sides?: string
  // fitted on the ship as it leaves the hangar, nothing to pay
  stock?: boolean
  // no shop sells it, as far as the price tracker knows
  noShop?: boolean
}

export interface ShipModule {
  id: string
  kind: ModuleKind
  // the game's name, never translated
  name: string
  // figures it brings in each slot it fits
  fits: Record<string, Figures>
  summary: string
  facts: BayFact[]
  // announced, not in the game yet
  planned?: boolean
  price?: ModulePrice
  // medical modules only
  tier?: 1 | 2 | 3
  // cargo grids added to the ship's own, in SCU cubes as the game files give them (the sheet's hold draws them)
  hold?: HoldGrid[]
}

export interface BaySlot {
  id: string
  label: string
  // one word, for the bay's tag on the ship's picture
  short: string
  // hardware port size (S1, S3, XL)
  port: string
  // position on the top-down render in percent (left, top, width, height)
  box?: [number, number, number, number]
  // tag over the bay instead of under it
  above?: boolean
}

export interface BayPreset {
  id: string
  label: string
  pick: Record<string, string>
}

export interface ModularShip {
  id: 'retaliator' | 'apollo' | 'aurora-mk2' | 'galaxy'
  name: string
  maker: string
  slugs: string[]
  // FleetYards class name for the pictures, when the site has no sheet
  hull?: string
  // size of the top-down render (FleetYards, nose to the left) the bay boxes were measured on
  plan?: { w: number; h: number }
  slots: BaySlot[]
  modules: ShipModule[]
  // before any module
  base: Figures
  // production: sold or in production only, the picker says so
  status: 'ingame' | 'production'
  statusNote?: string
  intro: string
  // what the 4.10.3 notes (Evocati IAE-BUILD) changed on the modules
  leak?: string
  // how modules go on and off, when the sources say
  swap?: string
  presets: BayPreset[]
  // preset the picker opens on
  start: string
}
// one and many ("1 torpille", "4 torpilles"); the hold reads in SCU
export const FIGURE_UNIT: Record<Exclude<Figure, 'scu'>, [string, string]> = {
  torpedoes: [msg('torpille'), msg('torpilles')],
  missiles: [msg('missile S2'), msg('missiles S2')],
  shield: [msg('bouclier S1'), msg('boucliers S1')],
  troopers: [msg('soldat'), msg('soldats')],
  reactors: [msg('réacteur'), msg('réacteurs')],
  bed1: [msg('lit T1'), msg('lits T1')],
  bed2: [msg('lit T2'), msg('lits T2')],
  bed3: [msg('lit T3'), msg('lits T3')],
}

export const FIGURE_LABEL: Record<Figure, string> = {
  scu: msg('Soute'),
  torpedoes: msg('Torpilles'),
  missiles: msg('Missiles S2'),
  shield: msg('Bouclier S1 en plus'),
  troopers: msg('Soldats'),
  reactors: msg('Réacteurs de raffinage'),
  bed1: msg('Lits T1'),
  bed2: msg('Lits T2'),
  bed3: msg('Lits T3'),
}

export const KIND_LABEL: Record<ModuleKind, string> = {
  empty: msg('Vide'),
  cargo: msg('Cargo'),
  ordnance: msg('Armement'),
  medbay: msg('Médical'),
  combat: msg('Combat'),
  troops: msg('Troupes'),
  crew: msg('Équipage'),
  science: msg('Science'),
  fuel: msg('Carburant'),
  bio: msg('Agriculture'),
  landing: msg('Hangar'),
  refinery: msg('Raffinerie'),
  telescope: msg('Exploration'),
  collider: msg('Laboratoire'),
  command: msg('Commande'),
  build: msg('Construction'),
}

export const KIND_TONE: Record<ModuleKind, 'muted' | 'amber' | 'red' | 'green' | 'violet' | 'cyan'> = {
  empty: 'muted',
  cargo: 'amber',
  ordnance: 'red',
  medbay: 'green',
  combat: 'violet',
  troops: 'cyan',
  crew: 'cyan',
  science: 'cyan',
  fuel: 'amber',
  bio: 'green',
  landing: 'cyan',
  refinery: 'violet',
  telescope: 'cyan',
  collider: 'violet',
  command: 'cyan',
  build: 'amber',
}

interface BayTotals {
  scu: number
  torpedoes: number
  missiles: number
  shield: number
  troopers: number
  reactors: number
  bed1: number
  bed2: number
  bed3: number
  beds: number
}

// the hull's figures plus each picked module's
export function configure(ship: ModularShip, pick: Record<string, string>): BayTotals {
  const t: BayTotals = { scu: 0, torpedoes: 0, missiles: 0, shield: 0, troopers: 0, reactors: 0, bed1: 0, bed2: 0, bed3: 0, beds: 0 }
  const add = (f: Figures) => {
    for (const k of Object.keys(f) as Figure[]) t[k] += f[k] ?? 0
  }
  add(ship.base)
  for (const slot of ship.slots) {
    const mod = ship.modules.find((m) => m.id === pick[slot.id])
    if (mod && mod.fits[slot.id]) add(mod.fits[slot.id])
  }
  t.beds = t.bed1 + t.bed2 + t.bed3
  return t
}

// in sheet order, only the figures the ship can have
export function shownFigures(ship: ModularShip, totals: BayTotals): { figure: Figure; value: number }[] {
  const keys = new Set<Figure>(Object.keys(ship.base) as Figure[])
  for (const m of ship.modules) for (const f of Object.values(m.fits)) for (const k of Object.keys(f) as Figure[]) keys.add(k)
  return (Object.keys(FIGURE_LABEL) as Figure[]).filter((k) => keys.has(k)).map((k) => ({ figure: k, value: totals[k] }))
}

/** @public used by the data repo (la-citadelle-donnees) */
export function validPick(ship: ModularShip, pick: Record<string, string>): boolean {
  return ship.slots.every((s) => {
    const m = ship.modules.find((x) => x.id === pick[s.id])
    return Boolean(m && m.fits[s.id] && !m.planned)
  })
}
