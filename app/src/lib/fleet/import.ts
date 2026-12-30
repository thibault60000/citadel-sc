import type { FleetCatShip } from './catalog'
import { norm } from '@/lib/search/match'

// json hangar exports (Hangar Transfer Format from Hangar XPLORer, FleetYards…)
const MAX = 400
// ship_name is the player's nickname in the Hangar Transfer Format, so it comes last
const FIELDS = ['name', 'slug', 'shipSlug', 'model', 'ship', 'title', 'shipName', 'ship_name']
const COUNTS = ['quantity', 'qty', 'count', 'amount', 'number']

interface Found {
  ship: FleetCatShip
  n: number
}
interface Parsed {
  found: Found[]
  unknown: string[]
}

// full name, and the model without the maker when no other ship has it; longest first
function keys(ships: FleetCatShip[]): [string, FleetCatShip][] {
  const out = new Map<string, FleetCatShip | null>()
  const put = (k: string, s: FleetCatShip) => {
    if (k.length < 3) return
    out.set(k, out.has(k) && out.get(k) !== s ? null : s)
  }
  for (const s of ships) {
    const full = norm(s.name)
    put(full, s)
    put(norm(s.slug.replace(/-/g, ' ')), s)
    const maker = s.maker ? norm(s.maker) : ''
    // « Aegis Gladius » -> « gladius », « Anvil F7C-M Super Hornet » -> « f7c m super hornet »
    const first = full.split(' ')[0]
    const model =
      maker && full.startsWith(`${maker} `) ? full.slice(maker.length + 1) : first && full.split(' ').length > 1 ? full.split(' ').slice(1).join(' ') : ''
    if (model.length >= 4) put(model, s)
  }
  return [...out].filter((e): e is [string, FleetCatShip] => e[1] !== null).sort((a, b) => b[0].length - a[0].length)
}

// whole words only
function lookup(line: string, all: [string, FleetCatShip][]): FleetCatShip | null {
  const text = ` ${norm(line)} `
  for (const [k, s] of all) if (text.includes(` ${k} `)) return s
  return null
}

function entries(raw: string): [string, number][] {
  let data: unknown
  try {
    data = JSON.parse(raw.trim())
  } catch {
    return []
  }
  const d = data as Record<string, unknown> | null
  const list: unknown[] = Array.isArray(data) ? data : ([d?.ships, d?.items, d?.fleet, d?.vehicles].find(Array.isArray) ?? [])
  return list.slice(0, MAX).flatMap((x): [string, number][] => {
    if (typeof x === 'string') return [[x, 1]]
    const o = (x ?? {}) as Record<string, unknown>
    // Hangar Transfer Format also lists components and decorations
    if (typeof o.entity_type === 'string' && o.entity_type !== 'ship') return []
    const name = FIELDS.map((f) => o[f]).find((v) => typeof v === 'string' && v) as string | undefined
    const c = Number(COUNTS.map((f) => o[f]).find((v) => typeof v === 'number'))
    return name ? [[name, c >= 1 && c <= 50 ? c : 1]] : []
  })
}

export function parseHangar(raw: string, ships: FleetCatShip[]): Parsed {
  const all = keys(ships)
  const by = new Map<string, Found>()
  const unknown: string[] = []
  for (const [line, n] of entries(raw)) {
    const s = lookup(line, all)
    if (!s) {
      if (line.length > 2) unknown.push(line.slice(0, 80))
      continue
    }
    const cur = by.get(s.slug)
    if (cur) cur.n += n
    else by.set(s.slug, { ship: s, n })
  }
  return { found: [...by.values()], unknown }
}
