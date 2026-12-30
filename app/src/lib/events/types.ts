export type RewardKind = 'paint' | 'cooler' | 'radar' | 'powerplant' | 'blade' | 'tractor' | 'salvage' | 'weapon' | 'armor' | 'blueprint' | 'outfit' | 'other'

export interface Reward {
  name: string
  // french label: "Refroidisseur BriskAir IC-10"
  label: string
  kind: RewardKind
  image: string | null
}

export interface Tier {
  points: number
  rewards: Reward[]
}

export type TrackId = 'transport' | 'collection' | 'defense' | 'total'

export interface TrackContract {
  name: string
  // french title from the game's translation, when the contract is in our list
  title: string
  missionId: string | null
  group: string
  contractor: string
  // track points needed before the contract shows up
  required: number
  points: number
  // points divided between party members
  split: boolean
  uec: number | null
  once: boolean
  // runs needed from zero to the track cap
  runs: number
}

export interface Track {
  id: TrackId
  name: string
  cap: number
  tiers: Tier[]
  contracts: TrackContract[]
}

export interface Pick {
  track: TrackId
  contract: string
  badge: string
  why: string
}

export interface EventGuide {
  key: string
  name: string
  // contracts.json "event"
  missionsEvent: string | null
  start: string | null
  end: string | null
  // end date from guides, not official, so the event stays listed past it
  endTentative?: boolean
  image: string | null
  intro: string
  tracks: Track[]
  picks: Pick[]
  tips: string[]
  faq: { q: string; a: string }[]
  twitch?: TwitchDrops | null
  // generated for calendar events with no hand-written guide; numbers only until its intro
  // is written in prose.json (key guide:<key>), and the prose to-do lists it until then
  auto?: boolean
  // source page and its opening paragraphs, to check the french intro against; never shown
  wiki?: string
  about?: string
}

export interface TwitchDrops {
  start: string
  end: string
  reward: string
  about: string
  hours: number
  steps: string[]
  // caveat shown under the steps
  note: string | null
  url: string
}

// past events (data-snapshot/past-events.json); "percent" is the whole server's progress
export type PastUnit = 'points' | 'scu' | 'missions' | 'percent' | 'phase' | 'chapter'

export interface PastTier {
  // in the event's unit; null when never published, then the tier goes by its rank
  at: number | null
  // "Phase 2", "Les deux chapitres"
  label: string | null
  rewards: Reward[]
}

export interface PastTrack {
  id: string
  name: string
  tone: 'cyan' | 'green' | 'amber' | 'red' | 'violet'
  // shown under the name: who it was for, how it filled
  note: string | null
  tiers: PastTier[]
}

export interface PastEvent {
  key: string
  name: string
  start: string
  end: string
  // "4.10.1", when known
  patch: string | null
  image: string | null
  intro: string
  how: string
  unit: PastUnit
  tracks: PastTrack[]
}
