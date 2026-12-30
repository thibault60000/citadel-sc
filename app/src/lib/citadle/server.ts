// server side of Citadle; the ship of the day is never sent before it is found
import crypto from 'node:crypto'
import { shipImage, ships } from '@/lib/data'
import { shipUrlSlug } from '@/lib/ships/url'
import { currentLang } from '@/i18n/runtime'
import type { Win } from '@/lib/games/board-server'
import { answerPool, dayKey, isDayKey, type CitadleShip } from './game'
import { randomRunId, runTokens } from '@/lib/games/token'
import { dailyPick } from '@/lib/games/pick'

const MAX_GUESSES = 80

// by language, since a few game names change with it (lib/data)
const rows = new Map<string, CitadleShip[]>()
// Wikelo specials are left out: they give the same clues as their hull (his IKTI suits carry no « Wikelo » in their name)
export function citadleShips(): CitadleShip[] {
  const lang = currentLang()
  const known = rows.get(lang)
  if (known) return known
  const list = ships()
    .filter((s) => !s.wikelo && !/\bWikelo\b/i.test(`${s.nameEn} ${s.name}`))
    .map((s) => {
      const bare = s.nameEn.replace(/^\S+\s+/, '')
      return {
        slug: s.slug,
        href: `/ships/${shipUrlSlug(s.slug)}`,
        name: s.name,
        maker: s.manufacturer,
        kind: s.kind,
        career: s.career,
        role: s.role,
        size: s.size,
        crew: s.crew.max ?? s.crew.min ?? null,
        cargo: s.cargo,
        length: s.dims?.length ? Math.round(s.dims.length * 10) / 10 : null,
        image: shipImage(s),
        ...(bare !== s.name ? { alias: `${bare} ${s.nameEn}` } : {}),
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
  rows.set(lang, list)
  return list
}
export const shipBySlug = (slug: unknown) => (typeof slug === 'string' ? citadleShips().find((s) => s.slug === slug) : undefined)

// orders the days and signs the tokens; the repository is public, the answers must not be
export const citadleSecret = () => process.env.CITADLE_SECRET || process.env.BETTER_AUTH_SECRET || 'citadle-local'
const secret = citadleSecret
const hmac = (text: string) => crypto.createHmac('sha256', secret()).update(text).digest('base64url')

// stays the same all day whatever the deploys bring (lib/games/pick.ts)
export const answerOf = (day: string): CitadleShip => dailyPick(answerPool(citadleShips()), day, hmac)

// r: run id, g: slugs guessed in order, w: found, u: gave up
interface Run {
  d: string
  r: string
  g: string[]
  w?: 1
  u?: 1
}

const tokens = runTokens<Run>(hmac, (run) => isDayKey(run.d))
export const sign = tokens.sign
export const readToken = tokens.read

export const newRun = (day = dayKey()): Run => ({ d: day, r: randomRunId(), g: [] })
export const canGuess = (run: Run) => !run.w && !run.u && run.g.length < MAX_GUESSES

// for the board (lib/games/board-server.ts)
export function citadleWin(token: unknown): Win | null {
  const run = readToken(token)
  return run?.w ? { day: run.d, run: run.r, tries: run.g.length } : null
}
