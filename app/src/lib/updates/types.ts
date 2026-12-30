// the update log in data-snapshot/updates.json, written by the data repository, read by the /tracker page

// live: every 3 hours, daily: once a day, weekly: once a week (each run also does the more frequent tiers)
export type Tier = 'live' | 'daily' | 'weekly'

// ok: refreshed, partiel: refreshed but one of its origins failed (its earlier items are kept),
// rejete: new data looked broken so the previous snapshot was kept, echec: the source failed, saute: not run
export type StepStatus = 'ok' | 'partiel' | 'rejete' | 'echec' | 'saute'

export interface StepLog {
  id: string
  status: StepStatus
  seconds: number
  count: number
  added: number
  removed: number
  changed: number
  message: string | null
  // quality phase findings, only when there are some
  quality?: StepQuality
}

// counts of the quality checks of one dataset in one run; details in data-snapshot/quality/<dataset>.json
export interface StepQuality {
  // placeholder names or pictures found, and taken out
  placeholders: number
  excluded: number
  // values outside what the game allows
  outOfBounds: number
  // fields whose fill rate fell by more than the allowed points
  fillDrops: number
  // stats that should only move with a patch and moved without one
  staticJumps: number
  // inputs missing (a cross-check file), odd things worth a look
  warnings: number
  // refused by the quality phase, its previous version kept
  rejected?: string
}

// the game build the data comes from (data-snapshot/quality/builds.json, in short)
export interface BuildState {
  current: string | null
  previous: string | null
  // a new build reached by two independent sources during this run
  newPatch: boolean
  since: string | null
  aligned: string[]
  lagging: string[]
}

export interface RunLog {
  at: string
  tier: Tier
  trigger: string
  seconds: number
  steps: StepLog[]
  // page of the run, when it has one
  url?: string
}

export interface SourceState {
  id: string
  label: string
  origin: string[]
  tier: Tier
  status: StepStatus
  lastAttempt: string | null
  lastSuccess: string | null
  // runs in a row that failed or were rejected
  failures: number
  count: number
  message: string | null
  // last run that added, removed or changed something (older logs lack it, then /tracker searches the history)
  lastChange?: string | null
}

export interface UpdatesFile {
  lastRun: RunLog | null
  sources: Record<string, SourceState>
  // descriptions still waiting for our own wording (they are hidden until then)
  proseMissing: number
  history: RunLog[]
  build?: BuildState
}

// data-snapshot/overrides.json: values hand-corrected on top of a source's script output, so the next automatic run
// isn't the only word on them and /tracker can show them. Written by hand, never by a
// script; add an entry whenever you edit a data-snapshot file directly
export interface ManualOverride {
  // a source id of the data repository, to group it under the right row on /tracker
  source: string
  note: string
  by: string
  at: string
}
