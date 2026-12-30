export type MissionTag =
  | 'fps'
  | 'space'
  | 'bunker'
  | 'cave'
  | 'outpost'
  | 'asteroid'
  | 'station'
  | 'derelict'
  | 'escort'
  | 'defense'
  | 'assassination'
  | 'bounty'
  | 'patrol'
  | 'sabotage'
  | 'bombing'
  | 'rescue'
  | 'recovery'
  | 'delivery'
  | 'hauling'
  | 'mining'
  | 'salvage'
  | 'refuel'
  | 'investigation'
  | 'repair'
  | 'collection'
  | 'group'

export interface Encounter {
  // ships to expect, from the mission spawn tables
  min: number
  max: number
  ships: string[]
  faction: string | null
}

export interface Cargo {
  name: string
  min: number | null
  max: number | null
  // counted in SCU, else in pieces (older snapshots lack it)
  scu?: boolean
}

// one variant of a board contract; the scope is the game's own word
export interface MissionOffer {
  scope: 'Local' | 'Regional' | 'Global' | 'Intra-System' | null
  // rank asked by the company, and by its guild
  standing: string | null
  guildRank: string | null
  reputation: number | null
  guildReputation: number | null
  minutes: number | null
  // older snapshots lack it
  reward?: number | null
  haul: Cargo[]
}

export interface Mission {
  id: string
  title: string
  // in-game English title, to match community guides and the wiki
  titleEn: string
  // game localisation keys (older snapshots lack them), for the other languages
  titleKey?: string | null
  textKey?: string | null
  type: string
  typeLabel: string
  category: 'career' | 'story' | 'event'
  // null for the tutorials, given by nobody
  contractor: string | null
  illegal: boolean
  shareable: boolean
  rewardMin: number | null
  rewardMax: number | null
  // worked out from the difficulty as the game does, not written in its files: shown with "≈"
  rewardComputed?: boolean
  buyIn: number | null
  reputation: number | null
  standing: string | null
  systems: string[]
  regions: string[]
  places: string[]
  destinations: string[]
  items: { name: string; amount: number }[]
  blueprints: string[]
  haul: Cargo[]
  // temporary event this contract belongs to
  event: string | null
  minutes: number | null
  onceOnly: boolean
  tags: MissionTag[]
  // 1 very easy .. 6 extreme, one per merged variant
  difficulty: number[]
  enemies: Encounter | null
  allies: Encounter | null
  crimeStatMax: number | null
  requiredContracts: number | null
  cooldownMin: number | null
  maxPlayers: number | null
  text: string
  variants: number
  // every game contract the card stands for (one per variant)
  ids?: string[]
  // taken at a board of Nyx I (guild: "Guild Contracts", personal: "Personal Contracts") instead of the mobiGlas
  board?: 'guild' | 'personal'
  guild?: string | null
  // easiest first
  offers?: MissionOffer[]
  // still in the game files, no longer offered since 5.0
  retired?: boolean
}

export interface MissionsFile {
  version: string
  missions: Mission[]
}

export interface DayOfYear {
  month: number
  day: number
}

export interface CalendarEvent {
  name: string
  text: string
  start: DayOfYear
  end: DayOfYear | null
  // length in days when the calendar only dates the first one (older snapshots lack it)
  days?: number | null
  image: string | null
  colors: [string, string]
  // name of the matching contract event, when the game files hold its contracts
  missionsEvent: string | null
}

// French texts of Wikelo contracts, keyed by the lowercase English contract name
export type WikeloFrench = Record<string, { title: string; text: string | null }>
