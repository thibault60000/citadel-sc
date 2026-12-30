// server side; every stat is placed among its family
import { gear, gearSlugOf, listedParts, partSlugOf, ships } from '../data'
import { placeHref } from '../links'
import { gearEntries } from '../mining/gear'
import { COMPARE_GROUPS, famKey, groupOf, type CompareFamily, type CompareLot, type CompareOption } from './families'
import type { CompareItem, CompareKind, CompareRef } from './types'
import { gearItem, miningItem, partItem } from './gear-items'
import { shipItem } from './ship-item'
import type { Built } from './stat'
import type { Lang } from '@/i18n/config'
import { currentLang, intlLocale } from '@/i18n/runtime'

// families

// one catalogue per language, built on first use
const built = new Map<Lang, { catalog: Map<string, Built>; byFamily: Map<string, Built[]> }>()

function all() {
  const lang = currentLang()
  const ready = built.get(lang)
  if (ready) return ready
  const list: Built[] = [...ships().map(shipItem), ...gear().map(gearItem), ...listedParts().map(partItem), ...gearEntries().map(miningItem)]
  const catalog = new Map(list.map((b) => [b.key, b]))
  const byFamily = new Map<string, Built[]>()
  for (const b of list) byFamily.set(famKey(b), [...(byFamily.get(famKey(b)) ?? []), b])
  // share of the family each stat beats, ties counting half
  for (const members of byFamily.values()) {
    const values = new Map<string, number[]>()
    for (const m of members)
      for (const g of m.groups) for (const s of g.stats) if (s.better && s.v != null) values.set(s.id, [...(values.get(s.id) ?? []), s.v])
    for (const m of members)
      for (const g of m.groups)
        for (const s of g.stats) {
          const pool = values.get(s.id)
          if (!s.better || s.v == null || !pool || pool.length < 2) continue
          const below = pool.filter((x) => (s.better === 'high' ? x < s.v! : x > s.v!)).length
          const same = pool.filter((x) => x === s.v).length - 1
          s.pct = Math.round(((below + same / 2) / (pool.length - 1)) * 1000) / 1000
        }
  }
  const out = { catalog, byFamily }
  built.set(lang, out)
  return out
}

// a key saved before a copy was folded into its twin (lib/gear/twins.ts, listedParts) leads to the kept sheet
function canonicalKey(key: string): string {
  const [kind, slug] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)]
  if (kind === 'gear') return `gear:${gearSlugOf(slug)}`
  if (kind === 'part') return `part:${partSlugOf(slug)}`
  return key
}

export function compareItem(key: string): CompareItem | null {
  const { catalog } = all()
  return catalog.get(key) ?? catalog.get(canonicalKey(key)) ?? null
}

export const compareRef = (it: CompareItem): CompareRef => ({
  key: it.key,
  kind: it.kind,
  family: it.family,
  familyLabel: it.familyLabel,
  name: it.name,
  image: it.image,
})

// for a page's compare button, without building the whole catalogue
export function refFor(kind: CompareKind, slug: string): CompareRef | null {
  const it = compareItem(`${kind}:${slug}`)
  return it ? compareRef(it) : null
}

// same family, same size first, then nearest on the family's first stat
export function suggestions(items: CompareItem[], max = 6): CompareOption[] {
  if (!items.length) return []
  const first = items[0]
  const members = all().byFamily.get(famKey(first)) ?? []
  const taken = new Set(items.map((i) => i.key))
  const stats = first.groups.flatMap((g) => g.stats)
  // a salvage ship or a miner is matched on its trade, not on its guns
  const lead = stats.find((s) => (s.id === 'salvRate' || s.id === 'ore') && s.v != null) ?? stats.find((s) => s.better && s.v != null)
  const target = lead ? items.map((i) => i.groups.flatMap((g) => g.stats).find((s) => s.id === lead.id)?.v ?? 0).reduce((a, b) => a + b, 0) / items.length : 0
  const sizeOf = (b: Built) => b.groups.flatMap((g) => g.stats).find((s) => s.id === 'size')?.v ?? null
  const size = sizeOf(first)
  return members
    .filter((m) => !taken.has(m.key))
    .map((m) => {
      const v = lead ? (m.groups.flatMap((g) => g.stats).find((s) => s.id === lead.id)?.v ?? null) : null
      const dist = v == null ? Infinity : Math.abs(v - target) / (Math.abs(target) || 1)
      return { m, d: dist + (size != null && sizeOf(m) !== size ? 1 : 0) + (m.cart ? 0 : 0.2) }
    })
    .sort((a, b) => a.d - b.d)
    .slice(0, max)
    .map(({ m }) => option(m))
}

// keeps link order, drops unknown keys and anything outside the first key's family
export function parseKeys(raw: string | undefined): CompareItem[] {
  const keys = [
    ...new Set(
      (raw ?? '')
        .split(',')
        .map((k) => decodeURIComponent(k.trim()))
        .filter(Boolean),
    ),
  ]
  // an old key and its twin's count once
  const items = [
    ...new Map(
      keys
        .map(compareItem)
        .filter((x): x is CompareItem => Boolean(x))
        .map((x) => [x.key, x]),
    ).values(),
  ]
  if (!items.length) return []
  return items.filter((i) => i.kind === items[0].kind && i.family === items[0].family).slice(0, 6)
}

// for the comparator's add list
export function familyRefs(it: CompareItem): CompareOption[] {
  return familyOptions(famKey(it)) ?? []
}

// picker

const GROUP_ORDER = COMPARE_GROUPS.map((g) => g.id)
function option(b: Built): CompareOption {
  return { ...compareRef(b), sub: b.sub, ...(b.tier ? { tier: b.tier } : {}), ...(b.facets?.length ? { facets: b.facets } : {}) }
}

function familyOf(members: Built[]): CompareFamily {
  const b = members[0]
  return { id: famKey(b), group: groupOf(b.kind, b.family), label: b.familyLabel, count: members.length }
}

// in the order of the picker's groups
export function compareFamilies(): CompareFamily[] {
  return [...all().byFamily.values()].map(familyOf).sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group))
}

// sorted by name
export function familyOptions(id: string): CompareOption[] | null {
  const members = all().byFamily.get(id)
  return members ? members.map(option).sort((a, b) => a.name.localeCompare(b.name, intlLocale())) : null
}

// item key -> place page -> cheapest price there
let sold: Map<string, Map<string, number>> | null = null
function soldAt() {
  if (sold) return sold
  const out = new Map<string, Map<string, number>>()
  const put = (key: string, href: string | null, price: number) => {
    if (!href || !(price > 0)) return
    const m = out.get(key) ?? new Map<string, number>()
    if (!m.has(href) || m.get(href)! > price) m.set(href, price)
    out.set(key, m)
  }
  for (const b of all().catalog.values()) for (const o of b.cart?.offers ?? []) put(b.key, o.href, o.price)
  for (const e of gearEntries()) for (const s of e.it.shops) put(`mining:${e.slug}`, placeHref(s.name, s.system), s.price)
  return (sold = out)
}

// for a station page's comparator, cheapest first
export function stationLots(href: string): CompareLot[] {
  const lots = new Map<string, Built[]>()
  for (const [key, at] of soldAt()) {
    const b = at.has(href) ? all().catalog.get(key) : null
    if (b) lots.set(famKey(b), [...(lots.get(famKey(b)) ?? []), b])
  }
  return [...lots.values()]
    .map((list) => ({ family: familyOf(list), prices: Object.fromEntries(list.map((b) => [b.key, soldAt().get(b.key)!.get(href)!])) }))
    .sort((a, b) => GROUP_ORDER.indexOf(a.family.group) - GROUP_ORDER.indexOf(b.family.group))
}
