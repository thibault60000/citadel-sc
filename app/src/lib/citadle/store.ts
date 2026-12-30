'use client'
// browser-only state of Citadle
import type { Cell } from './game'

export interface Row {
  slug: string
  cells: Cell[]
}
export interface DailyGame {
  day: string
  token: string | null
  rows: Row[]
  won: boolean
  gaveUp: boolean
  // set once found or given up
  answer: string | null
  // the name signed on the board
  signed: string | null
}
export interface Tally {
  played: number
  won: number
  streak: number
  best: number
  last: string | null
  // games won in 1, 2… 10 or more tries
  dist: number[]
}

const GAME_KEY = 'citadle.game'
const RECORD_KEY = 'citadle.record'
const NAME_KEY = 'citadle.name'

export const read = <T>(key: string): T | null => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}
export const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // private mode: the game holds as long as the page
  }
}

export const freshGame = (day: string): DailyGame => ({ day, token: null, rows: [], won: false, gaveUp: false, answer: null, signed: null })
export function loadGame(day: string): DailyGame {
  const g = read<DailyGame>(GAME_KEY)
  return g && g.day === day && Array.isArray(g.rows) ? { ...freshGame(day), ...g } : freshGame(day)
}
export const saveGame = (g: DailyGame) => write(GAME_KEY, g)

const emptyTally = (): Tally => ({ played: 0, won: 0, streak: 0, best: 0, last: null, dist: Array(10).fill(0) })
// Fragment passes its own key
export const loadTally = (key = RECORD_KEY): Tally => ({ ...emptyTally(), ...read<Tally>(key) })

// counts a finished day once; the streak goes on from yesterday, else starts again
export function countDay(r: Tally, day: string, yesterday: string, tries: number | null, key = RECORD_KEY): Tally {
  if (r.last === day) return r
  const dist = [...r.dist]
  if (tries) dist[Math.min(tries, 10) - 1] += 1
  const streak = tries ? (r.last === yesterday ? r.streak + 1 : 1) : 0
  const next = { played: r.played + 1, won: r.won + (tries ? 1 : 0), streak, best: Math.max(r.best, streak), last: day, dist }
  write(key, next)
  return next
}

export const loadName = () => {
  try {
    return localStorage.getItem(NAME_KEY) ?? ''
  } catch {
    return ''
  }
}
export const saveName = (n: string) => {
  try {
    localStorage.setItem(NAME_KEY, n)
  } catch {
    // private mode
  }
}

// the token's first part is plain json; the run marks the player's line on the board
export function runOf(token: string | null): string | null {
  if (!token) return null
  try {
    const b = token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/')
    return (JSON.parse(atob(b)) as { r?: string }).r ?? null
  } catch {
    return null
  }
}
