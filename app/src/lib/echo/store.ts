'use client'
// browser-only state of Écho; the pseudo is shared with Citadle
import { read, write } from '@/lib/citadle/store'
import type { Clue } from '@/lib/fragment/game'
import type { EchoHints } from '@/lib/echo/game'

export interface Row {
  slug: string
  clue: Clue
}
export interface EchoGame {
  day: string
  token: string | null
  rows: Row[]
  won: boolean
  gaveUp: boolean
  answer: string | null
  // the name signed on the board
  signed: string | null
  // 0 until known
  sounds: number
  hints: EchoHints
  // same key for the whole game, so the browser can cache the sounds
  listen?: string
}

const GAME_KEY = 'echo.game'
export const RECORD_KEY = 'echo.record'

export const freshGame = (day: string): EchoGame => ({
  day,
  token: null,
  rows: [],
  won: false,
  gaveUp: false,
  answer: null,
  signed: null,
  sounds: 0,
  hints: {},
})
export function loadGame(day: string): EchoGame {
  const g = read<EchoGame>(GAME_KEY)
  return g && g.day === day && Array.isArray(g.rows) ? { ...freshGame(day), ...g } : freshGame(day)
}
export const saveGame = (g: EchoGame) => write(GAME_KEY, g)
