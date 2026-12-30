// Écho: recognise the ship of the day by its engines. Pure, shared by the server and the browser; guesses and clues
// are Fragment's (a ship is a FragmentItem)
import { stepShareText } from '../games/share'

export const MAX_SOUNDS = 4
// squares of the shared grid
export const STEPS = 6
// per sound (keep in phase with the data repository's sound bank); long enough to hear an engine settle, short enough to stay light
export const CLIP_SECONDS = 15
// the player may reveal them at any time
export const HINTS = ['maker', 'size'] as const
export type HintKey = (typeof HINTS)[number]
export const isHint = (v: unknown): v is HintKey => HINTS.includes(v as HintKey)

// revealed so far; size is 1 to 6
export interface EchoHints {
  maker?: string
  size?: number
}

// numbers the games (« Écho #12 »); a new ship at midnight Paris time, like Citadle
const ECHO_START = '2026-12-05'
const dayIndex = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000)
export const echoNumber = (day: string) => Math.max(1, dayIndex(day) - dayIndex(ECHO_START) + 1)

// the grid spoils nothing: one square per guess, the found one green, unused ones dark
export const shareText = (o: { title: string; number: number | null; tries: number; won: boolean; url: string }): string =>
  stepShareText({ ...o, steps: STEPS, mark: '🔊' })
