// sorting the "lines" view: in the browser for a short listing, on the server for a long one, cut to a few hundred
// rows so the page stays light (?order=key ascending, ?order=-key descending, ?n= rows shown)
import type { TableColumn, TableRow } from './types'
import { intlLocale } from '@/i18n/runtime'

export interface TableSort {
  key: string
  dir: 'asc' | 'desc'
}

// rows shown at first, and added by each "show more"
export const LINES_STEP = 200
export const LINES_MAX = 600

// empty values last whatever the direction
export function sortRows(rows: TableRow[], sort: TableSort | null): TableRow[] {
  if (!sort) return rows
  const k = sort.key
  const m = sort.dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    const x = a.cells[k]?.v ?? null
    const y = b.cells[k]?.v ?? null
    if (x === y) return 0
    if (x === null) return 1
    if (y === null) return -1
    return typeof x === 'number' && typeof y === 'number' ? (x - y) * m : String(x).localeCompare(String(y), intlLocale()) * m
  })
}

// a click flips the same column; a new numeric column starts biggest first
export const nextSort = (sort: TableSort | null, c: TableColumn): TableSort =>
  sort?.key === c.key ? { key: c.key, dir: sort.dir === 'asc' ? 'desc' : 'asc' } : { key: c.key, dir: c.numeric ? 'desc' : 'asc' }

export const sortParam = (s: TableSort) => `${s.dir === 'desc' ? '-' : ''}${s.key}`

// base is the listing's url with its filters
export function linesHref(base: string, order: string | null | undefined, n?: string) {
  const [path, query] = base.split('?')
  const u = new URLSearchParams(query)
  if (order) u.set('order', order)
  if (n) u.set('n', n)
  return `${path}${u.size ? `?${u}` : ''}`
}

// `order` is the param to keep in the page's links, undefined for the page's default order
export function pageLines(rows: TableRow[], columns: TableColumn[], sp: { order?: string; n?: string }, initial?: TableSort) {
  const key = (sp.order ?? '').replace(/^-/, '')
  const asked = columns.some((c) => c.key === key) ? { key, dir: sp.order!.startsWith('-') ? ('desc' as const) : ('asc' as const) } : null
  const sort = asked ?? initial ?? null
  // "show more" adds a step at a time, up to a ceiling: no single address hands out a whole catalogue
  const n = Math.min(LINES_MAX, Math.max(LINES_STEP, Math.floor(Number(sp.n)) || 0))
  return {
    // sorted here: the browser only needs the text shown, not the raw numbers behind it
    rows: sortRows(rows, sort)
      .slice(0, n)
      .map((r) => ({ ...r, cells: Object.fromEntries(Object.entries(r.cells).map(([k, c]) => [k, c.t != null ? { ...c, v: null } : c])) })),
    total: rows.length,
    sort,
    order: asked ? sortParam(asked) : undefined,
    n: n > LINES_STEP ? String(n) : undefined,
  }
}
