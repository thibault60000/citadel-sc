'use client'
// « Fragment » state in this browser: today's game per mode (signed token and guesses), the record per mode over
// the days and the mode last played. The pseudo is Citadle's (one per player)
import { read, write } from '@/lib/citadle/store'
import { isMode, type Clue, type FragmentMode } from './game'

export interface Row {
  slug: string
  clue: Clue
}
export interface FragmentGame {
  mode: FragmentMode
  day: string
  token: string | null
  rows: Row[]
  won: boolean
  gaveUp: boolean
  answer: string | null
  // the name signed on the board
  signed: string | null
}

const gameKey = (mode: FragmentMode) => `fragment.game.${mode}`
export const recordKey = (mode: FragmentMode) => `fragment.record.${mode}`
const MODE_KEY = 'fragment.mode'

export const freshGame = (mode: FragmentMode, day: string): FragmentGame => ({
  mode,
  day,
  token: null,
  rows: [],
  won: false,
  gaveUp: false,
  answer: null,
  signed: null,
})
export function loadGame(mode: FragmentMode, day: string): FragmentGame {
  const g = read<FragmentGame>(gameKey(mode))
  return g && g.day === day && g.mode === mode && Array.isArray(g.rows) ? { ...freshGame(mode, day), ...g } : freshGame(mode, day)
}
export const saveGame = (g: FragmentGame) => write(gameKey(g.mode), g)

export const loadMode = (): FragmentMode | null => {
  const m = read<string>(MODE_KEY)
  return isMode(m) ? m : null
}
export const saveMode = (m: FragmentMode) => write(MODE_KEY, m)
