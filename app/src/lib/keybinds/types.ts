export type Mod = 'LAlt' | 'RAlt' | 'LCtrl' | 'RCtrl' | 'LShift' | null

export interface Bind {
  context: string
  keys: string[]
  mod: Mod
  hold: boolean
  tap: 'double' | null
  actionEn: string
  label: string
  explain: string
  anim: string | null
  // must fit on the keycap
  cap?: string
}

export interface KeybindFile {
  contexts: { id: string; label: string }[]
  binds: Bind[]
}
