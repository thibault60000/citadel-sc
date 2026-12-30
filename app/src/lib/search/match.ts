// site wide search: entry shape, categories and the scorer, shared by the palette and /search
import { sized } from '../images/key'

export type SearchKind =
  | 'page'
  | 'guide'
  | 'event'
  | 'ship'
  | 'set'
  | 'armor'
  | 'weapon'
  | 'part'
  | 'blueprint'
  | 'material'
  | 'ore'
  | 'mining'
  | 'commodity'
  | 'place'
  | 'body'
  | 'zone'
  | 'mission'
  | 'wikelo'
  | 'item'

// compact on the wire: [kind, title, sub, href, image, keywords, weight, twin]. The twin is the other page of the
// same thing (a ship part, gun or armour's blueprint, or the blueprint's finished item)
export type Entry = [SearchKind, string, string, string, string | null, string, number, string?]

export const KIND: Record<SearchKind, { label: string; cat: CatId }> = {
  page: { label: 'Page', cat: 'guides' },
  guide: { label: 'Guide', cat: 'guides' },
  event: { label: 'Événement', cat: 'guides' },
  ship: { label: 'Vaisseau', cat: 'ships' },
  set: { label: 'Set', cat: 'gear' },
  armor: { label: 'Armure', cat: 'gear' },
  weapon: { label: 'Arme', cat: 'gear' },
  part: { label: 'Composant de vaisseau', cat: 'ships' },
  blueprint: { label: 'Plan de fabrication', cat: 'craft' },
  material: { label: 'Matériau', cat: 'craft' },
  ore: { label: 'Minerai', cat: 'eco' },
  mining: { label: 'Matériel de minage', cat: 'gear' },
  commodity: { label: 'Marchandise', cat: 'eco' },
  place: { label: 'Lieu', cat: 'map' },
  body: { label: 'Astre', cat: 'map' },
  zone: { label: 'Zone contestée', cat: 'map' },
  mission: { label: 'Contrat', cat: 'jobs' },
  wikelo: { label: 'Wikelo', cat: 'jobs' },
  item: { label: 'Objet', cat: 'jobs' },
}

export type CatId = 'guides' | 'ships' | 'gear' | 'craft' | 'eco' | 'map' | 'jobs'
// the colour of the section each kind lives in (design/HANGAR.md, rule 2): A green, B blue, C violet, D orange
export const CATS: { id: CatId; label: string; color: string }[] = [
  { id: 'guides', label: 'Pages et guides', color: 'var(--green)' },
  { id: 'ships', label: 'Vaisseaux', color: 'var(--blue)' },
  { id: 'gear', label: 'Équipement', color: 'var(--violet)' },
  { id: 'map', label: 'Lieux', color: 'var(--green)' },
  { id: 'eco', label: 'Minerais et commerce', color: 'var(--amber)' },
  { id: 'craft', label: 'Fabrication', color: 'var(--violet)' },
  { id: 'jobs', label: 'Contrats et Wikelo', color: 'var(--green)' },
]

// pictures travel as their opaque /img paths (the snapshots never hand out a source url)
export function packImage(url: string | null | undefined): string | null {
  return url || null
}
export function unpackImage(key: string | null, px = 160): string | null {
  return key ? sized(key, px) : null
}

export function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

// one typo allowed on longer words (insert, delete or swap a letter)
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (i === a.length && i === b.length) return true
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i) ||
    a.slice(i) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  )
}

export interface Prepared {
  e: Entry
  title: string
  // a ship's name without its maker (« liberator » for « anvil liberator »): typing it is typing the whole name
  model: string | null
  words: string[]
  all: string
  more: string[]
}

export function prepare(e: Entry): Prepared {
  const title = norm(e[1])
  const all = `${title} ${norm(e[2])} ${e[5]}`
  const words = title.split(' ')
  const model = e[0] === 'ship' && words.length > 1 ? words.slice(1).join(' ') : null
  return { e, title, model, words, all, more: all.split(' ') }
}

export interface Hit {
  e: Entry
  score: number
}

export function search(list: Prepared[], query: string, limit = 400): Hit[] {
  const q = norm(query)
  if (!q) return []
  const tokens = [...new Set(q.split(' '))]
  const hits: Hit[] = []
  for (const p of list) {
    let score = 0
    for (const t of tokens) {
      let s = 0
      if (p.words.some((w) => w === t)) s = 4
      else if (p.words.some((w) => w.startsWith(t))) s = 3
      else if (p.more.some((w) => w.startsWith(t))) s = 1.6
      else if (t.length >= 3 && p.title.includes(t)) s = 1.4
      else if (t.length >= 3 && p.all.includes(t)) s = 0.8
      else if (t.length >= 4 && p.words.some((w) => near(w, t))) s = 1.2
      else if (t.length >= 5 && p.more.some((w) => near(w, t))) s = 0.6
      if (!s) {
        score = 0
        break
      }
      score += s
    }
    if (!score) continue
    if (p.title === q || p.model === q) score += 12
    else if (p.title.startsWith(q) || p.model?.startsWith(q)) score += 6
    else if (p.title.includes(q)) score += 3
    score += p.e[6] / 10 - p.title.length / 80
    hits.push({ e: p.e, score })
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit)
}

// matched parts of a title, for highlighting
export function marks(title: string, query: string): { text: string; on: boolean }[] {
  const tokens = norm(query)
    .split(' ')
    .filter((t) => t.length > 0)
  if (!tokens.length) return [{ text: title, on: false }]
  // letter by letter, so offsets stay the same as in the title
  const flat = title
    .split('')
    .map((c) => (c.normalize('NFD')[0] ?? c).toLowerCase())
    .join('')
  const on = new Array(title.length).fill(false)
  for (const t of tokens) {
    const re = new RegExp(`(^|[^a-z0-9])(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'g')
    for (const m of flat.matchAll(re)) for (let i = 0; i < m[2].length; i++) on[m.index + m[1].length + i] = true
  }
  const out: { text: string; on: boolean }[] = []
  for (let i = 0; i < title.length; i++) {
    const last = out[out.length - 1]
    if (last && last.on === on[i]) last.text += title[i]
    else out.push({ text: title[i], on: on[i] })
  }
  return out
}

// a blueprint found beside its item shows once, as the item's line, which links to the plan
export function mergeTwins(hits: Hit[]): Hit[] {
  const found = new Set(hits.map((h) => h.e[3]))
  return hits.filter((h) => !(h.e[0] === 'blueprint' && h.e[7] && found.has(h.e[7])))
}

// results grouped by category, best group first
export function groupHits(hits: Hit[], per: number) {
  const by = new Map<CatId, Hit[]>()
  for (const h of hits) {
    const c = KIND[h.e[0]].cat
    by.set(c, [...(by.get(c) ?? []), h])
  }
  return [...by.entries()]
    .map(([id, list]) => ({ cat: CATS.find((c) => c.id === id)!, list: list.slice(0, per), total: list.length, best: list[0].score }))
    .sort((a, b) => b.best - a.best)
}
