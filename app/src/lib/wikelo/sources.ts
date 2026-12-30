// where the items with no shop table come from (data-snapshot/item-sources.json), and the reverse: what a place holds
import { missions, starBody, starPlace, starmap, wikelo } from '../data'
import { itemHref, placeRef } from '../links'
import { zone } from '../contested/zones'
import { intlLocale, t } from '@/i18n/runtime'
import { nb } from '../ui'
import type { Item, ItemSource } from './types'
import { readData } from '../data-dir'

let file: Record<string, ItemSource[]> | null = null
function all(): Record<string, ItemSource[]> {
  if (!file) {
    try {
      file = readData('item-sources.json')
    } catch {
      file = {}
    }
  }
  return file!
}

export const itemSources = (id: string): ItemSource[] => all()[id] ?? []

interface SourceLink {
  href: string | null
  label: string
  tone: string
}

export function sourceLinks(s: ItemSource): SourceLink[] {
  const out: SourceLink[] = []
  const systems = new Set(starmap().systems.map((x) => x.name))
  for (const name of s.places ?? []) {
    const ref = placeRef(name)
    if (ref) out.push({ href: ref.href, label: ref.name, tone: 'chip--cyan' })
    // a whole system has no page of its own
    else if (systems.has(name)) out.push({ href: null, label: t('Système {name}', { name }), tone: 'chip--cyan' })
  }
  if (s.zone) {
    const z = zone(s.zone)
    if (z) out.push({ href: `/contested-zones/${z.slug}`, label: z.name, tone: 'chip--red' })
  }
  if (s.contracts) {
    const c = contractsLink(s.contracts)
    if (c) out.push({ href: c.href, label: `${nb(c.n, 'contrat')}${c.label ? ` · ${c.label}` : ''}`, tone: 'chip--amber' })
  }
  if (s.event) out.push({ href: '/events', label: s.event, tone: 'chip--violet' })
  for (const name of s.items ?? []) out.push({ href: itemHref(name), label: name, tone: 'chip--amber' })
  return out
}

// /contracts filters the page understands (French type label, system, a word of the French title)
function contractsLink(c: NonNullable<ItemSource['contracts']>) {
  const list = missions().missions
  const typeLabel = c.type ? list.find((m) => m.type === c.type)?.typeLabel : undefined
  const base = list.filter((m) => (!typeLabel || m.typeLabel === typeLabel) && (!c.system || m.systems.includes(c.system)))
  const q = c.q?.toLowerCase()
  // a keyword of the titles (French or in-game English), rewards or blueprints, as /contracts searches; one that finds
  // nothing drops the link
  const shown = q
    ? base.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.titleEn?.toLowerCase().includes(q) ||
          m.items.some((i) => i.name.toLowerCase().includes(q)) ||
          m.blueprints.some((b) => b.toLowerCase().includes(q)),
      )
    : base
  if (!shown.length) return null
  const params = new URLSearchParams()
  if (typeLabel) params.set('type', typeLabel)
  if (c.system) params.set('system', c.system)
  if (q) params.set('q', c.q!)
  return { href: `/contracts?${params}`, n: shown.length, label: [t(typeLabel), c.system].filter(Boolean).join(', ') }
}

export interface Find {
  item: Item
  source: ItemSource
  // wikelo contracts asking for it
  asks: number
}

let reverse: Map<string, Find[]> | null = null
// every /map slug a source names, with what can be found there
function byPlace(): Map<string, Find[]> {
  if (reverse) return reverse
  reverse = new Map()
  const w = wikelo()
  const asks = new Map<string, number>()
  for (const c of w.contracts) for (const o of c.orders) asks.set(o.id, (asks.get(o.id) ?? 0) + 1)
  for (const [id, sources] of Object.entries(all())) {
    const item = w.items[id]
    if (!item) continue
    for (const source of sources)
      for (const name of source.places ?? []) {
        const slug = placeRef(name)?.href.replace('/map/', '')
        if (!slug) continue
        const list = reverse.get(slug) ?? []
        if (!list.some((f) => f.item.id === id)) list.push({ item, source, asks: asks.get(id) ?? 0 })
        reverse.set(slug, list)
      }
  }
  return reverse
}

export function findsInZone(slug: string): Find[] {
  const w = wikelo()
  const asks = new Map<string, number>()
  for (const c of w.contracts) for (const o of c.orders) asks.set(o.id, (asks.get(o.id) ?? 0) + 1)
  const out: Find[] = []
  for (const [id, sources] of Object.entries(all())) {
    const source = sources.find((s) => s.zone === slug)
    if (source && w.items[id]) out.push({ item: w.items[id], source, asks: asks.get(id) ?? 0 })
  }
  return sortFinds(out)
}

const sortFinds = (l: Find[]) => [...l].sort((a, b) => b.asks - a.asks || a.item.name.localeCompare(b.item.name, intlLocale()))

// what a body or place holds, named here, then on the body around it (or on the places of this body)
export function findsAt(slug: string): { here: Find[]; around: Find[]; aroundName: string | null } {
  const map = byPlace()
  const here = map.get(slug) ?? []
  const seen = new Set(here.map((f) => f.item.id))
  let around: Find[] = []
  let aroundName: string | null = null
  const place = starPlace(slug)
  if (place?.body) {
    const body = starBody(place.body)
    around = (map.get(place.body) ?? []).filter((f) => !seen.has(f.item.id))
    aroundName = body?.name ?? null
  } else if (starBody(slug)) {
    // the places of the body (its stations and outposts) count as here
    for (const p of starmap().places.filter((x) => x.body === slug))
      for (const f of map.get(p.slug) ?? [])
        if (!seen.has(f.item.id)) {
          seen.add(f.item.id)
          here.push(f)
        }
  }
  return { here: sortFinds(here), around: sortFinds(around), aroundName }
}
