// Fragment zooms out of a picture after each wrong guess. Pure, shared by the server (which keeps the answer and cuts
// the picture) and the browser
import { roleClue } from '../games/role'
import { stepShareText } from '../games/share'

export type FragmentMode = 'ships' | 'gear' | 'places'
export const MODES: FragmentMode[] = ['ships', 'gear', 'places']
export const isMode = (m: unknown): m is FragmentMode => m === 'ships' || m === 'gear' || m === 'places'
// modes with a daily board, one each
export const RANKED: FragmentMode[] = ['ships', 'gear', 'places']

export interface FragmentItem {
  slug: string
  // /ships/anvil-arrow, /gear/p4-ar-rifle, /map/lorville
  href: string
  name: string
  // for a place, its system
  maker: string | null
  // ships: Vaisseau, Terrestre, Gravlev; gear: weapon type (« Pistol ») or armour weight (« armor:heavy »);
  // places: city, station, outpost
  cat: string
  // places only, null when none
  planet?: string | null
  moon?: string | null
  // line under the name in the guess list when it is not the maker (« Aberdeen · Hurston »)
  sub?: string
  // ships only, 1 (snub) to 6 (capital)
  size?: number | null
  // ships only, French role (« Chasseur léger »), translated when shown
  role?: string | null
  image: string | null
  // extra search words
  alias?: string
}

// share of the picture's width shown at each step, about a quarter wider each time
export const ZOOM = [0.12, 0.15, 0.19, 0.24, 0.3, 0.38, 0.48, 0.6, 0.76, 1] as const
export const STEPS = ZOOM.length
export const stepOf = (wrong: number) => Math.min(wrong, STEPS - 1)

export type Hint = 'hit' | 'miss'
export interface Clue {
  maker: Hint
  cat: Hint
  // ships: the answer is larger (up) or smaller (down); absent when unknown
  size?: 'up' | 'down' | 'same'
  // ships: same role, a word in common (« Chasseur lourd » for « Chasseur léger »), or none
  role?: 'hit' | 'near' | 'miss'
  // places; two places on no moon count as the same moon
  planet?: Hint
  moon?: Hint
}

export function clueOf(g: FragmentItem, a: FragmentItem): Clue {
  const size = g.size != null && a.size != null ? (a.size > g.size ? 'up' : a.size < g.size ? 'down' : 'same') : undefined
  const place =
    a.planet !== undefined
      ? ({ planet: (g.planet ?? null) === (a.planet ?? null) ? 'hit' : 'miss', moon: (g.moon ?? null) === (a.moon ?? null) ? 'hit' : 'miss' } as const)
      : {}
  const role = g.role !== undefined && a.role !== undefined ? roleClue(g.role, a.role) : undefined
  return {
    maker: g.maker && g.maker === a.maker ? 'hit' : 'miss',
    cat: g.cat === a.cat ? 'hit' : 'miss',
    ...(size ? { size } : {}),
    ...(role ? { role } : {}),
    ...place,
  }
}

// entries with the very same picture count as the same answer
export const sameAs = (g: FragmentItem, a: FragmentItem) => g.slug === a.slug || Boolean(g.image && g.image === a.image)

// numbers the games (« Fragment #12 »); a new picture at midnight Paris time, like Citadle
const FRAGMENT_START = '2026-11-15'
const dayIndex = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000)
export const fragmentNumber = (day: string) => dayIndex(day) - dayIndex(FRAGMENT_START) + 1

// the grid spoils nothing: one square per guess, the found one green, unreached steps dark
export const shareText = (o: { title: string; number: number | null; tries: number; won: boolean; url: string }): string =>
  stepShareText({ ...o, steps: STEPS, mark: '🔍' })
