import { currentLang } from '@/i18n/runtime'
import { DASH_KINDS, dashKind, plainText, SHIP_PARTS, type DashEntity, type DashKind, type DashPart } from '@/lib/dashboard/kinds'

let index: Promise<DashEntity[]> | null = null
export const loadIndex = () =>
  (index ??= fetch(`/api/${currentLang()}/dashboard`)
    .then((r) => (r.ok ? (r.json() as Promise<DashEntity[]>) : []))
    .catch(() => {
      index = null
      return []
    }))

// each block's search words: « prix », « plan »…
const KIND_WORDS = DASH_KINDS.map((k) => ({
  k,
  words: new Set(
    plainText(`${k.words} ${k.label}`)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2),
  ),
}))
// the words that name a part of a ship's sheet (« soute », « discrétion », « combat »…)
const PART_WORDS = SHIP_PARTS.map((p) => ({
  p,
  words: new Set(
    plainText(`${p.words} ${p.label}`)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2),
  ),
}))
const partsNamed = (w: string) => PART_WORDS.filter((x) => [...x.words].some((kw) => kw === w || (w.length >= 4 && kw.startsWith(w)))).map((x) => x.p)
const STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'un', 'une', 'ou', 'mon', 'ma', 'mes', 'a', 'au', 'en'])

interface Hit {
  kind: DashKind
  entity?: DashEntity
  // a ship's part: « soute carrack » is the Carrack's hold, alone
  part?: DashPart
  score: number
}

function nameScore(title: string, terms: string[]) {
  const joined = terms.join(' ')
  const score = title === joined ? 100 : title.startsWith(joined) ? 70 : new RegExp(`(^|[^a-z0-9])${terms[0]}`).test(title) ? 45 : 20
  // each word at the start of a word of the name counts (« hull c » is the Hull C, not the Hull A of « misc »)
  // the shortest name wins between namesakes: « cutlass black » is the Cutlass Black before its PYAM Exec edition
  const extra = Math.max(0, title.length - joined.length)
  return (
    score +
    terms.filter((t) => new RegExp(`(^|[^a-z0-9])${t}([^a-z0-9]|$)`).test(title)).length * 15 +
    (title.endsWith(joined) ? 25 : 0) -
    Math.min(20, extra * 0.5)
  )
}

// « discrétion gladius », « soute carrack »: a part named, a ship for the rest of the words
function partSearch(words: string[], entities: DashEntity[]): Hit[] {
  const parts = [...new Set(words.flatMap(partsNamed))]
  const rest = words.filter((w) => !partsNamed(w).length)
  const ship = dashKind('ship')
  if (!parts.length || !rest.length || !ship) return []
  const hits: Hit[] = []
  for (const e of entities) {
    if (e.kind !== 'ship') continue
    const title = plainText(e.title)
    if (!rest.every((t) => `${title} ${plainText(e.alias ?? '')}`.includes(t))) continue
    const score = nameScore(title, rest) + 60
    for (const p of parts) hits.push({ kind: ship, entity: e, part: p, score })
  }
  return hits
}

export function search(q: string, entities: DashEntity[], intents = true): Hit[] {
  const words = plainText(q)
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP.has(w))
  if (!words.length) return []
  const byPart = intents ? partSearch(words, entities) : []
  // a word that names a block (« prix », « plan », « routes ») says which block; the others name the subject
  const intent = new Map<string, number>()
  const subject: string[] = []
  for (const w of words) {
    const named = intents ? KIND_WORDS.filter((x) => [...x.words].some((kw) => kw === w || (w.length >= 4 && kw.startsWith(w)))) : []
    if (named.length) named.forEach((x) => intent.set(x.k.kind, (intent.get(x.k.kind) ?? 0) + 1))
    else subject.push(w)
  }
  const hits: Hit[] = []
  for (const { k } of KIND_WORDS) {
    const n = intent.get(k.kind) ?? 0
    if (n && !subject.length) hits.push({ kind: k, score: 60 + n * 10 + (k.pick ? 0 : 20) })
  }
  const terms = subject.length ? subject : intent.size ? [] : words
  if (terms.length)
    for (const e of entities) {
      const kind = dashKind(e.kind)
      if (!kind) continue
      if (intent.size && !intent.has(e.kind)) continue
      const title = plainText(e.title)
      const all = `${title} ${plainText(e.alias ?? '')} ${plainText(e.sub)}`
      if (!terms.every((t) => all.includes(t))) continue
      let score = nameScore(title, terms) + (intent.get(e.kind) ?? 0) * 40
      // with no word for the block, the ship's own card before its routes
      if (!intent.size && e.kind === 'routes') score -= 15
      hits.push({ kind, entity: e, score })
    }
  // a word taken for a block (« carte ») may belong to a name: then every word names the subject
  if (!hits.length && !byPart.length && intent.size && intents) return search(q, entities, false)
  hits.push(...byPart)
  return hits.sort((a, b) => b.score - a.score || (a.entity?.title ?? '').localeCompare(b.entity?.title ?? '')).slice(0, 40)
}
