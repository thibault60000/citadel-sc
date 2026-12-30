// game timers a player can follow from the site (catalog.ts)

export type TimerGroup = 'mine' | 'pyro' | 'stanton' | 'nyx' | 'general'
export type TimerTone = 'cyan' | 'green' | 'amber' | 'violet' | 'red'
// high: two sources agree on the number; medium: one good source or sources a little apart; low: players' estimates
export type Confidence = 'high' | 'medium' | 'low'

export interface TimerPhase {
  label: string
  // seconds
  s: number
  tone: TimerTone
  // what to do now, shown under the countdown
  hint?: string
}

export interface TimerDef {
  id: string
  name: string
  group: TimerGroup
  // « PYAM-EXHANG-0-1 », « Stations Hathor (PAF) »
  where: string
  // when to press start: « quand tu imprimes une carte »
  trigger: string
  // a single countdown (seconds) or phases; `loop` starts the phases again at the end
  s?: number
  phases?: TimerPhase[]
  loop?: boolean
  // a loop every server shares; epoch is the start of its first phase and cycle a measured turn (ms), the phases
  // scaled to it. The player can still shift it from what they see (store.ts)
  global?: { epoch: number; cycle: number }
  // the player gives the duration (a refinery job, a claim); `s` is only the value offered first
  custom?: boolean
  // runs several times at once (one per station, per ship), each run gets a name
  multi?: string
  // a few presets for `custom` (label, seconds)
  presets?: [string, number][]
  note?: string
  confidence: Confidence
  // version the numbers were checked against
  patch: string
  sources: string[]
  // the site's page about it
  href?: string
  // own: made by the player (custom.ts); edited: a site timer whose durations the player changed
  own?: boolean
  edited?: boolean
}

export interface RunningTimer {
  key: string
  def: string
  // ms; for a loop the start of its first phase, maybe in the past when synced
  at: number
  // seconds, for `custom` ones
  s?: number
  // « PAF Daymar 1 », « Cutlass Black »
  label?: string
  // when the end (or the last phase change) and the « soon » warning before it were announced
  told?: number
  warned?: number
}
