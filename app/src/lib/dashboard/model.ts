// « Mon tableau de bord » lives in a cookie (a few hundred bytes) so the server can render each block with the site's
// components; the browser then rearranges them without a reload

import { arrange, DASH_COLS, DASH_MAX_H, DASH_MIN_H, DASH_MIN_W, nextSpot } from './layout'

// a kind's starting width, before the player resizes it on the grid
export type DashWidth = 'half' | 'full'
export const startCols = (w: DashWidth) => (w === 'full' ? DASH_COLS : DASH_COLS / 2)

export interface DashBlock {
  // unique on the board, since the same kind can appear twice (two ores)
  key: string
  // « ore », « zone », « events »…
  kind: string
  // an ore's slug, a zone's…, none for « events »
  id?: string
  // place and size on the 12-column grid, in columns and rows; h 0 = not measured yet (the browser fits it to what
  // the block shows)
  x: number
  y: number
  w: number
  h: number
  // compact: the gist only (the hold in 3d without its figures, the best price only…)
  c?: boolean
}

// wide enough for a block to show more (three events instead of one, two columns of prices…)
export const isWide = (b: Pick<DashBlock, 'w'>) => b.w >= 8

export const DASH_COOKIE = 'lc-tableau'
export const DASH_PATH = '/dashboard'
export const DASH_MAX = 24
// the board as home page: "/" shows it (src/proxy.ts), "/?home=site" still shows the site's home
export const HOME_COOKIE = 'lc-accueil'
export const HOME_BOARD = 'tableau'
// written when off too: account sync reads a missing cookie as « nothing here » and would bring the old one back
const HOME_OFF = 'site'
export const SITE_HOME = '/?home=site'

// `k.kind.id.x-y-w-h` (`c` after h = compact) joined by `~`, a cookie value that needs no escaping. Boards saved
// before the grid end in `h`/`f` (half or full width, `c` for compact): they keep their order and widths
const SAFE = /^[\w-]{1,80}$/
const BOX = /^(\d{1,2})-(\d{1,4})-(\d{1,2})-(\d{1,2})(c?)$/
export function encodeDash(blocks: DashBlock[]): string {
  return blocks
    .slice(0, DASH_MAX)
    .map((b) => [b.key, b.kind, b.id ?? '', `${b.x}-${b.y}-${b.w}-${b.h}${b.c ? 'c' : ''}`].join('.'))
    .join('~')
}

export function decodeDash(raw: string | null | undefined): DashBlock[] {
  if (!raw) return []
  const out: DashBlock[] = []
  // the old blocks have no place yet: they follow one another, each where the next one fits
  const loose: DashBlock[] = []
  for (const part of raw.split('~').slice(0, DASH_MAX)) {
    const [key, kind, id, size] = part.split('.')
    if (!SAFE.test(key ?? '') || !SAFE.test(kind ?? '') || (id && !SAFE.test(id)) || [...out, ...loose].some((b) => b.key === key)) continue
    const base = { key, kind, ...(id ? { id } : {}) }
    const box = BOX.exec(size ?? '')
    if (box) {
      const w = Math.min(DASH_COLS, Math.max(DASH_MIN_W, Number(box[3])))
      const h = Number(box[4])
      out.push({
        ...base,
        x: Math.min(DASH_COLS - w, Number(box[1])),
        y: Number(box[2]),
        w,
        h: h ? Math.min(DASH_MAX_H, Math.max(DASH_MIN_H, h)) : 0,
        ...(box[5] ? { c: true } : {}),
      })
    } else {
      loose.push({ ...base, x: 0, y: 0, w: size?.startsWith('f') ? DASH_COLS : DASH_COLS / 2, h: 0, ...(size?.endsWith('c') ? { c: true } : {}) })
    }
  }
  let board = arrange(out)
  for (const b of loose) board = [...board, { ...b, ...nextSpot(board, b.w) }]
  return board
}

export const newKey = () => Math.random().toString(36).slice(2, 8)

// kept a year, this site only
export function saveDash(blocks: DashBlock[]) {
  const v = encodeDash(blocks)
  document.cookie = `${DASH_COOKIE}=${v}; path=/; max-age=${v ? 60 * 60 * 24 * 365 : 0}; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`
}

export function readDashCookie(): DashBlock[] {
  const m = document.cookie.match(new RegExp(`(?:^|; )${DASH_COOKIE}=([^;]*)`))
  return decodeDash(m?.[1])
}

export function setDashHome(on: boolean) {
  document.cookie = `${HOME_COOKIE}=${on ? HOME_BOARD : HOME_OFF}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`
}

export const readDashHome = () => document.cookie.split('; ').includes(`${HOME_COOKIE}=${HOME_BOARD}`)
