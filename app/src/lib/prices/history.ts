// price history, one compact series per commodity, terminal and item, written by the data repository at each
// update and read by /api/prices for the charts. A series keeps a point only when its price moves (plus the last
// day seen), so a price that holds for a month costs one point and the files stay small in the repository.
//   point: [day, ...values], day = whole days since 1970-01-01 (utc), a value null when there was none that day
import { slugify } from '../wikelo/parse'

type Value = number | null
export type Point = [number, ...Value[]]
export interface Series {
  // the last price holds until this day
  l: number
  p: Point[]
}
export interface HistoryFile {
  // newest observation applied (unix seconds); the file that saw the latest prices wins a merge
  seen: number
  series: Record<string, Series>
}

export const HISTORY_FILES = {
  commodities: 'price-history-commodities.json',
  terminals: 'price-history-terminals.json',
  items: 'price-history-items.json',
} as const
export type HistoryKind = keyof typeof HISTORY_FILES

export const emptyHistory = (): HistoryFile => ({ seen: 0, series: {} })

// rounded like the site shows them, whole aUEC from 100 up, a decimal or two for cheap goods
export function roundPrice(v: number | null | undefined): Value {
  if (v == null || !Number.isFinite(v)) return null
  const a = Math.abs(v)
  const k = a >= 100 ? 1 : a >= 10 ? 10 : 100
  return Math.round(v * k) / k
}

const same = (a: Value[], b: Value[]) => a.length === b.length && a.every((x, i) => x === b[i])

// a point only when the price moved, else only the last day seen moves on. An observation older than the last
// point is ignored (a stale snapshot never rewrites the past)
export function record(s: Series | undefined, day: number, values: Value[]): Series {
  const v = values.map(roundPrice)
  if (!s || !s.p.length) return { l: day, p: [[day, ...v]] }
  const p = s.p.slice()
  const last = p[p.length - 1]
  if (day < last[0]) return s
  if (day === last[0]) {
    p[p.length - 1] = [day, ...v]
    // back to the previous price on the same day, so that point says nothing any more
    const prev = p[p.length - 2]
    if (prev && same(prev.slice(1), v)) p.pop()
  } else if (!same(last.slice(1), v)) p.push([day, ...v])
  return { l: Math.max(s.l, day), p }
}

// points ordered by day, dropping those that repeat the price before
function compress(points: Point[]): Point[] {
  const out: Point[] = []
  for (const x of [...points].sort((a, b) => a[0] - b[0])) {
    const prev = out[out.length - 1]
    if (prev && prev[0] === x[0]) out[out.length - 1] = x
    else if (!prev || !same(prev.slice(1), x.slice(1))) out.push(x)
  }
  return out
}

// merges two copies (main and the data branch whose pull request is not merged yet), keeping every series and
// point; on a day both have, the copy that saw the latest prices wins
export function mergeHistory(a: HistoryFile, b: HistoryFile): HistoryFile {
  const [older, newer] = a.seen > b.seen ? [b, a] : [a, b]
  const series: Record<string, Series> = {}
  for (const key of new Set([...Object.keys(older.series), ...Object.keys(newer.series)])) {
    const o = older.series[key]
    const n = newer.series[key]
    if (!o || !n) {
      series[key] = (o ?? n)!
      continue
    }
    const byDay = new Map<number, Point>()
    for (const x of o.p) byDay.set(x[0], x)
    for (const x of n.p) byDay.set(x[0], x)
    series[key] = { l: Math.max(o.l, n.l), p: compress([...byDay.values()]) }
  }
  return { seen: Math.max(a.seen, b.seen), series }
}

// series not seen within the window are dropped; an older start folds into one point on the first day kept (the
// price that held then), so the chart still starts at the right level
export function trimHistory(file: HistoryFile, today: number, keepDays: number): HistoryFile {
  const from = today - keepDays + 1
  const series: Record<string, Series> = {}
  for (const [key, s] of Object.entries(file.series)) {
    if (s.l < from) continue
    const before = s.p.filter((x) => x[0] < from)
    const kept = s.p.filter((x) => x[0] >= from)
    const start = before.length ? ([from, ...before[before.length - 1].slice(1)] as Point) : null
    series[key] = { l: s.l, p: start && kept[0]?.[0] !== from ? [start, ...kept] : kept }
  }
  return { seen: file.seen, series }
}

// one line per series, sorted, so a data pull request shows which series moved and the file stays compact
export function serializeHistory(file: HistoryFile): string {
  const keys = Object.keys(file.series).sort()
  const lines = keys.map((k) => `    ${JSON.stringify(k)}: ${JSON.stringify(file.series[k])}`)
  return `{\n  "seen": ${file.seen},\n  "series": {${lines.length ? `\n${lines.join(',\n')}\n  ` : ''}}\n}\n`
}

export function parseHistory(text: string | null | undefined): HistoryFile | null {
  if (!text) return null
  try {
    const f = JSON.parse(text) as HistoryFile
    if (!f || typeof f !== 'object' || typeof f.series !== 'object' || f.series === null) return null
    return { seen: Number(f.seen) || 0, series: f.series }
  } catch {
    return null
  }
}

// ------------------------------------------------------------------ keys --

// a commodity's day: cheapest place to buy, average buy price, best place to sell, average sell price
interface SpotPrice {
  price: number
}
export function commodityValues(buy: SpotPrice[], sell: SpotPrice[]): Value[] {
  const avg = (l: SpotPrice[]) => (l.length ? l.reduce((t, x) => t + x.price, 0) / l.length : null)
  return [buy.length ? Math.min(...buy.map((x) => x.price)) : null, avg(buy), sell.length ? Math.max(...sell.map((x) => x.price)) : null, avg(sell)]
}

// lowest shop price and the average; with three shops or more, a price a third or three times the median is a typo
// in one report (2 120 for 20 155), not a bargain
export function itemValues(prices: number[]): Value[] {
  let l = prices.filter((x) => x > 0)
  if (l.length >= 3) {
    const mid = l.slice().sort((a, b) => a - b)[Math.floor(l.length / 2)]
    l = l.filter((x) => x >= mid / 3 && x <= mid * 3)
  }
  return l.length ? [Math.min(...l), l.reduce((t, x) => t + x, 0) / l.length] : [null, null]
}

export type Side = 'buy' | 'sell'
// keyed by name and place, since two gateways share a name
export function terminalKey(commodity: string, side: Side, terminal: string, place: string): string {
  return `${commodity}.${side}.${slugify(place === terminal ? terminal : `${terminal} ${place}`)}`
}

// ship is its in-game price, rent its daily rental price
/** @public used by the data repo (la-citadelle-donnees) */
export type ItemKind = 'component' | 'gear' | 'mining' | 'ship' | 'rent'
export const itemKey = (kind: ItemKind, slug: string) => `${kind}.${slug}`
