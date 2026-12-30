// game factions with a reputation ladder
export interface Standing {
  // game key of the rank ("FactionRep_Allied_Rank1"), the English name and the reputation it starts at
  key: string
  // null when the game gives this rank no name
  name: string | null
  min: number
}

export interface Faction {
  id: string
  slug: string
  name: string
  // Lawful, Unlawful, LawEnforcement, PrivateSecurity
  type: string
  lawful: boolean
  headquarters: string | null
  founded: string | null
  leadership: string | null
  focus: string | null
  area: string | null
  // the game's English text, translated by hand in reputations-fr.json
  description: string | null
  // the ladder the faction shares with others ("FactionReputation", "Hauling"…)
  scope: string
  ceiling: number | null
  standings: Standing[]
  image: string | null
}

export interface ReputationsFile {
  version: string
  factions: Faction[]
}

// French texts written by hand (reputations-fr.json), keyed by game name
export interface FactionFr {
  // the game's French name, when it differs from the English one
  name?: string
  lore: string
  hq: string | null
  leader: string | null
  focus: string | null
  area: string | null
  founded?: string
}

export interface ReputationsFr {
  factions: Record<string, FactionFr>
  ranks: Record<string, string>
  // en is the in-game (English) ladder name, shown under the translated title
  scopes: Record<string, { title: string; en: string; text: string }>
}
