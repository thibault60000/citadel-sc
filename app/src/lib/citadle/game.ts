// Citadle compares each guess with the answer column by column. Pure: the server compares the daily guesses so the
// answer never reaches the browser, and the browser compares the free games
import { roleClue, roleKey } from '../games/role'

export interface CitadleShip {
  slug: string
  // /ships/anvil-arrow
  href: string
  name: string
  maker: string | null
  kind: 'ship' | 'ground' | 'gravlev'
  // game career (Combat, Transporter…) and French role ("Chasseur léger"), translated when shown
  career: string | null
  role: string | null
  size: number | null
  crew: number | null
  cargo: number | null
  length: number | null
  image: string | null
  // extra search words (maker, short name)
  alias?: string
}

export type Hit = 'hit' | 'near' | 'miss'
export type Way = 'up' | 'down'
export interface Cell {
  s: Hit
  // for numbers, whether the answer is higher or lower
  d?: Way
}

export const COLUMNS = ['maker', 'kind', 'career', 'role', 'size', 'crew', 'cargo', 'length'] as const
export type Column = (typeof COLUMNS)[number]
export const MAX_NAME = 24

function number(a: number | null, b: number | null, close: (a: number, b: number) => boolean): Cell {
  if (a == null || b == null) return { s: a == null && b == null ? 'hit' : 'miss' }
  if (a === b) return { s: 'hit' }
  return { s: close(a, b) ? 'near' : 'miss', d: b > a ? 'up' : 'down' }
}
const ratio = (a: number, b: number) => Math.max(a, b) / Math.max(Math.min(a, b), 1e-9)

function compareColumn(col: Column, g: CitadleShip, a: CitadleShip): Cell {
  switch (col) {
    case 'maker':
      return { s: g.maker === a.maker ? 'hit' : 'miss' }
    case 'kind':
      return { s: g.kind === a.kind ? 'hit' : 'miss' }
    case 'career':
      return { s: g.career === a.career ? 'hit' : 'miss' }
    case 'role':
      return { s: roleClue(g.role, a.role) }
    case 'size':
      return number(g.size, a.size, (x, y) => Math.abs(x - y) <= 1)
    case 'crew':
      return number(g.crew, a.crew, (x, y) => Math.abs(x - y) <= 1 || ratio(x, y) <= 1.25)
    case 'cargo':
      return number(g.cargo, a.cargo, (x, y) => x > 0 && y > 0 && (Math.abs(x - y) <= 4 || ratio(x, y) <= 1.25))
    case 'length':
      return number(roundLength(g.length), roundLength(a.length), (x, y) => ratio(x, y) <= 1.15)
  }
}

const roundLength = (m: number | null) => (m == null ? null : Math.round(m))

export function compare(g: CitadleShip, a: CitadleShip): Cell[] {
  return COLUMNS.map((c) => compareColumn(c, g, a))
}

// ships the clues cannot tell apart (a Gladius and its Valiant edition) count as found together
export function twins(g: CitadleShip, a: CitadleShip): boolean {
  return g.slug === a.slug || compare(g, a).every((c) => c.s === 'hit')
}

// a new ship at midnight, Paris time
const CITADLE_ZONE = 'Europe/Paris'
const CITADLE_START = '2026-11-12'

export function dayKey(at: Date = new Date()): string {
  return new Intl.DateTimeFormat('sv-se', { timeZone: CITADLE_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at)
}
export const isDayKey = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)

const dayIndex = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000)
// « Citadle #12 »
export const dayNumber = (day: string) => dayIndex(day) - dayIndex(CITADLE_START) + 1
export function shiftDay(day: string, by: number): string {
  return new Date((dayIndex(day) + by) * 86_400_000).toISOString().slice(0, 10)
}

// ms until midnight in Paris, summer time or not
export function untilNext(now: Date = new Date()): number {
  const today = dayKey(now)
  let lo = now.getTime()
  let hi = lo + 26 * 3_600_000
  // binary search for the first instant whose Paris day is not today
  while (hi - lo > 1000) {
    const mid = Math.floor((lo + hi) / 2)
    if (dayKey(new Date(mid)) === today) lo = mid
    else hi = mid
  }
  return hi - now.getTime()
}

// one per group of twins, the shortest (the base hull rather than an edition)
export function answerPool(all: CitadleShip[]): CitadleShip[] {
  const seen = new Map<string, CitadleShip>()
  const key = (s: CitadleShip) => [s.maker, s.kind, s.career, roleKey(s.role), s.size, s.crew, s.cargo, roundLength(s.length)].join('|')
  // by slug, not by name: a few names change with the language, the answer must not
  for (const s of [...all].filter((x) => x.image).sort((a, b) => a.slug.length - b.slug.length || a.slug.localeCompare(b.slug))) {
    if (!seen.has(key(s))) seen.set(key(s), s)
  }
  return [...seen.values()].sort((a, b) => a.slug.localeCompare(b.slug))
}

const SQUARE: Record<Hit, string> = { hit: '🟩', near: '🟧', miss: '🟥' }
export function shareText({ number, tries, rows, url, title }: { number: number | null; tries: number; rows: Cell[][]; url: string; title: string }): string {
  const shown = rows.length > 8 ? [...rows.slice(0, 3), null, ...rows.slice(-4)] : rows
  const grid = shown.map((r) => (r ? r.map((c) => SQUARE[c.s]).join('') : '⋮')).join('\n')
  return `${title}${number ? ` #${number}` : ''} · ${tries} 🚀\n${grid}\n${url}`
}

// letters, digits and a few signs, trimmed
export function cleanName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const s = raw
    .normalize('NFC')
    .replace(/[^\p{L}\p{N} ._\-'\u2019]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NAME)
  return s.length >= 2 ? s : null
}

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
// accents and case ignored, every typed word must be in the name or aliases; Fragment uses it for ships and gear too
export function searchShips<T extends { slug: string; name: string; alias?: string }>(all: T[], query: string, skip: Set<string>, limit = 8): T[] {
  const q = fold(query).trim()
  if (!q) return []
  const parts = q.split(/\s+/)
  const hits = all.filter((s) => !skip.has(s.slug) && parts.every((p) => fold(`${s.name} ${s.alias ?? ''}`).includes(p)))
  // names starting with the query first; the model without its maker counts as a start
  const rank = (s: T) => {
    const n = fold(s.name)
    const bare = n.replace(/^\S+\s+/, '')
    return n.startsWith(q) || bare.startsWith(q) ? 0 : 1
  }
  return hits.sort((a, b) => rank(a) - rank(b) || a.name.length - b.name.length || a.name.localeCompare(b.name)).slice(0, limit)
}
