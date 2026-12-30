// Wikelo's trades, shipped as data-snapshot/wikelo.json

export type ContractCategory = 'monnaie' | 'armes' | 'armures' | 'vehicules' | 'vaisseaux' | 'divers'

export interface ItemRef {
  id: string
  name: string
  // "50x", "36 SCU", blueprint...
  quantity: number | null
  unit: 'x' | 'SCU' | 'blueprint'
}

export interface Contract {
  id: string
  name: string
  category: ContractCategory
  image: string | null
  quote: string | null
  reputationMin: string | null
  reputationGain: number | null
  requires: string[]
  orders: ItemRef[]
  // every item the contract can give (all bundles together)
  rewards: ItemRef[]
  // bundles of which only one is handed out (older snapshots lack it)
  alternatives?: ItemRef[][] | null
  // only in the game files so far: its rank and picture are not known
  source?: 'game'
}

export interface AcquisitionTable {
  title: string
  summary: string | null
  headers: string[]
  rows: string[][]
}

export interface Acquisition {
  // buy / loot / craft / mine... -> yes | no | unknown
  flags: { key: string; value: 'yes' | 'no' | 'unknown' }[]
  missions: string[]
  notes: string[]
  tables: AcquisitionTable[]
}

// checked by hand, in data-snapshot/item-sources.json keyed by item id
export type ItemSourceKind = 'creature' | 'loot' | 'mission' | 'salvage' | 'harvest' | 'event' | 'shop' | 'reward'
export interface ItemSource {
  kind: ItemSourceKind
  // in French, what to do and where
  text: string
  // starmap names (bodies, places, systems)
  places?: string[]
  // as /contracts filters (type is the English mission type)
  contracts?: { type?: string; system?: string; q?: string }
  // a contested zone slug
  zone?: string
  event?: string
  // other items involved (what to hand in, what it buys), by name
  items?: string[]
  confidence: 'sure' | 'probable'
  refs?: string[]
}

export interface Item {
  id: string
  name: string
  // when the translation has them
  nameFr?: string | null
  summaryFr?: string | null
  descriptionFr?: string | null
  specs?: { label: string; value: string }[]
  className?: string | null
  uuid?: string | null
  type: string | null
  rarity: string | null
  manufacturer: string | null
  image: string | null
  summary: string | null
  description: string | null
  places: string[]
  acquisition: Acquisition
}

export interface WikeloCatalog {
  contracts: Contract[]
  items: Record<string, Item>
}

// a category in an address (/wikelo?cat=ships): the data keeps its French names
export const CATEGORY_SLUG: Record<ContractCategory, string> = {
  vaisseaux: 'ships',
  vehicules: 'vehicles',
  armures: 'armor',
  armes: 'weapons',
  monnaie: 'currency',
  divers: 'misc',
}
