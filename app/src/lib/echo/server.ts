// server side of Écho. The sound bank sits outside the public files (from the data repository); sounds are
// served by rank, never by file name, and the answer is never sent before it is found
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { currentLang } from '@/i18n/runtime'
import { dayKey, isDayKey } from '@/lib/citadle/game'
import type { FragmentItem } from '@/lib/fragment/game'
import { fragmentItems } from '@/lib/fragment/server'
import type { Win } from '@/lib/games/board-server'
import { ships } from '@/lib/data'
import { cutMp3 } from './mp3'
import { CLIP_SECONDS, MAX_SOUNDS, type EchoHints, type HintKey } from './game'
import { randomRunId, runTokens } from '@/lib/games/token'
import { dailyPick } from '@/lib/games/pick'

const MAX_GUESSES = 50

// bank

interface BankEntry {
  // class in the game files (AEGS_Gladius); slug when the tool knew it
  class?: string
  slug?: string
  // <16 hex>.mp3 in the game's order, named after their content so ships sharing a sound share a file.
  // `file` is the older one-clip-per-ship format
  files?: string[]
  file?: string
}
interface Bank {
  build?: string
  ships: BankEntry[]
}

const FILE = /^[0-9a-f]{16}\.mp3$/
const bankDir = () => process.env.ECHO_DIR || path.join(process.cwd(), '.cache', 'echo')

let bank: { at: number; mtime: number; ships: Map<string, string[]> } | null = null
// slug -> clips; re-read when the manifest changes, checked twice a minute at most
function soundOf(): Map<string, string[]> {
  const now = Date.now()
  if (bank && now - bank.at < 30_000) return bank.ships
  const file = path.join(bankDir(), 'manifest.json')
  let mtime = 0
  try {
    mtime = fs.statSync(file).mtimeMs
  } catch {
    bank = { at: now, mtime: 0, ships: new Map() }
    return bank.ships
  }
  if (bank && bank.mtime === mtime) {
    bank.at = now
    return bank.ships
  }
  const out = new Map<string, string[]>()
  try {
    const read = JSON.parse(fs.readFileSync(file, 'utf8')) as Bank
    const byClass = new Map(ships().map((s) => [s.className?.toLowerCase(), s.slug]))
    for (const e of read.ships ?? []) {
      const files = [...new Set((Array.isArray(e?.files) ? e.files : [e?.file]).filter((f): f is string => typeof f === 'string' && FILE.test(f)))].slice(
        0,
        MAX_SOUNDS,
      )
      if (!files.length) continue
      const slug = (e.slug && ships().some((s) => s.slug === e.slug) ? e.slug : null) ?? (e.class ? byClass.get(e.class.toLowerCase()) : undefined)
      if (slug && !out.has(slug)) out.set(slug, files)
    }
  } catch {
    // the bank is being written, keep the last one
    if (bank) return bank.ships
  }
  bank = { at: now, mtime, ships: out }
  forget()
  return out
}
// clears everything derived from the bank
const forget = () => {
  lists.clear()
  pool = null
  days.clear()
  clips.clear()
}
/** @public used by the data repo (la-citadelle-donnees) */
export const resetBank = () => {
  bank = null
  forget()
}

// list

// ships as Fragment shows them (base models only), limited to those with a sound
const lists = new Map<string, FragmentItem[]>()
export function echoItems(): FragmentItem[] {
  const sounds = soundOf()
  const lang = currentLang()
  const known = lists.get(lang)
  if (known) return known
  const out = fragmentItems().ships.filter((s) => sounds.has(s.slug))
  lists.set(lang, out)
  return out
}
export const itemBySlug = (slug: unknown) => (typeof slug === 'string' ? echoItems().find((s) => s.slug === slug) : undefined)
// ships with the very same clips are the same answer
const soundKey = (slug: string) => soundOf().get(slug)?.join('+')
export const sameSound = (a: FragmentItem, b: FragmentItem) => a.slug === b.slug || (soundKey(a.slug) != null && soundKey(a.slug) === soundKey(b.slug))

// one per set of clips, the shortest slug (the base model); sorted by slug, never by name
let pool: FragmentItem[] | null = null
export function answerPool(): FragmentItem[] {
  soundOf()
  if (pool) return pool
  const seen = new Map<string, FragmentItem>()
  for (const s of [...echoItems()].sort((a, b) => a.slug.length - b.slug.length || a.slug.localeCompare(b.slug))) {
    const f = soundKey(s.slug)!
    if (!seen.has(f)) seen.set(f, s)
  }
  pool = [...seen.values()].sort((a, b) => a.slug.localeCompare(b.slug))
  return pool
}

// answer

// the repository is public, the answers must not be; same secret as Citadle, another salt
export const echoSecret = () => process.env.CITADLE_SECRET || process.env.BETTER_AUTH_SECRET || 'citadle-local'
const hmac = (text: string) => crypto.createHmac('sha256', echoSecret()).update(`echo|${text}`).digest('base64url')

// a day's answer stays the same all day whatever the deploys bring (lib/games/pick.ts); a free game draws from its seed.
// Undefined while the bank is empty
export function answerOf(day: string, free?: string): FragmentItem | undefined {
  const pool = answerPool()
  if (!pool.length) return undefined
  if (free)
    return pool[
      parseInt(
        crypto
          .createHash('sha256')
          .update(hmac(`free|${free}`))
          .digest('hex')
          .slice(0, 12),
        16,
      ) % pool.length
    ]
  const known = days.get(day)
  if (known) return known
  const answer = dailyPick(pool, day, hmac)
  // only a few days are ever asked (today, yesterday)
  if (days.size > 8) days.clear()
  days.set(day, answer)
  return answer
}
const days = new Map<string, FragmentItem>()

// token

// r: run id, g: slugs guessed in order, w: found, u: gave up, f: free game seed, h: hints revealed
interface Run {
  d: string
  r: string
  g: string[]
  w?: 1
  u?: 1
  f?: string
  h?: HintKey[]
}

const tokens = runTokens<Run>(hmac, (run) => isDayKey(run.d))
export const sign = tokens.sign
export const readToken = tokens.read

export const newRun = (free: boolean, day = dayKey()): Run => ({ d: day, r: randomRunId(), g: [], ...(free ? { f: randomRunId() } : {}) })
// a listening key has no run and can only fetch sounds
export const isGame = (run: Run | null): run is Run => Boolean(run?.r)
export const canGuess = (run: Run) => isGame(run) && !run.w && !run.u && run.g.length < MAX_GUESSES
export const runAnswer = (run: Run) => answerOf(run.d, run.f)
// signs the day (and free game seed) without the guesses, so it is the same for a whole game and every player of a
// day, and browsers and caches can keep the sounds
export const listenKey = (run: Run) => sign({ d: run.d, r: '', g: [], ...(run.f ? { f: run.f } : {}) })
// all of them can be heard from the start
export const runSounds = (run: Run) => {
  const answer = runAnswer(run)
  return answer ? (soundOf().get(answer.slug)?.length ?? 0) : 0
}
// only the revealed hints (all once the game is over), so the browser cannot read them early
export function runHints(run: Run): EchoHints {
  const answer = runAnswer(run)
  if (!answer) return {}
  const open = (k: HintKey) => Boolean(run.w || run.u) || Boolean(run.h?.includes(k))
  return { ...(open('maker') && answer.maker ? { maker: answer.maker } : {}), ...(open('size') && answer.size ? { size: answer.size } : {}) }
}
export const revealHint = (run: Run, hint: HintKey): Run => (run.h?.includes(hint) ? run : { ...run, h: [...(run.h ?? []), hint] })

// for the board; free games have none
export function echoWin(token: unknown): Win | null {
  const run = readToken(token)
  return isGame(run) && run.w && !run.f ? { day: run.d, run: run.r, tries: run.g.length } : null
}

// sound

// cut clips, least recently used dropped first
const clips = new Map<string, Buffer>()
const KEEP = 40
async function clip(file: string): Promise<Buffer | null> {
  const known = clips.get(file)
  if (known) {
    clips.delete(file)
    clips.set(file, known)
    return known
  }
  try {
    const body = cutMp3(await fs.promises.readFile(path.join(bankDir(), file)), CLIP_SECONDS)
    if (!body) return null
    clips.set(file, body)
    if (clips.size > KEEP) clips.delete(clips.keys().next().value!)
    return body
  } catch {
    return null
  }
}

// by rank (0 is the first); soundTag gives the browser's cache tag, which never names the file
export async function echoSound(run: Run, index = 0): Promise<Buffer | null> {
  const file = soundFile(run, index)
  return file ? clip(file) : null
}
const soundFile = (run: Run, index: number) => {
  const answer = runAnswer(run)
  return answer && Number.isInteger(index) && index >= 0 ? soundOf().get(answer.slug)?.[index] : undefined
}
export const soundTag = (run: Run, index: number) => {
  const file = soundFile(run, index)
  return file ? `"${hmac(`tag|${file}`).slice(0, 16)}"` : null
}
