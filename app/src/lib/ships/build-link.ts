import { bayTurret, held, partOf, splitOf, type Bays, type BuildData, type Picks } from './build'
import { gunKinds, themeFit, themePicks, THEMES, type GunKind, type ThemeKey } from './build-themes'

// `?p=combat` : a recommended build as it comes, followed to the newest best parts when the catalogue changes
// `?p=combat&b=3k2f0` : that build, retouched ; `?b=0x7qa.2k2f0` : changes on top of the stock ship
// each change of `b` = the slot index (base 36) and a 4-letter tag of the part, changes split by dots; a slot split mount
// by mount: the slot index, `_`, then the tag of each mount's part (`0_k2f0k2f07qa17qa1`)
// `&m=1x2ab-0k9fz` : turrets added, split by dots: the bay index (base 36) and a tag of the turret, then for each of its
// guns that is not the stock one `-`, the gun row (base 36) and a tag of the gun

const TAG = 4
// FNV-1a of the slug in base 36: 4 letters tell apart the 30 or so parts that fit one slot
export function partTag(slug: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < slug.length; i += 1) h = Math.imul(h ^ slug.charCodeAt(i), 0x01000193) >>> 0
  return (h % 36 ** TAG).toString(36).padStart(TAG, '0')
}

const same = (d: BuildData, a: Picks, b: Picks, i: number) => held(d, a, i) === held(d, b, i)

export function shareQuery(d: BuildData, picks: Picks, base: ThemeKey | null, weapon: GunKind | null = null, bays: Bays = {}): string {
  const from = base ? themePicks(d, base, weapon) : {}
  const changes = d.slots
    .map((s, i) => {
      if (same(d, picks, from, i)) return null
      const split = splitOf(picks, i)
      if (split && split.some((x) => x !== split[0])) return `${i.toString(36)}_${split.map(partTag).join('')}`
      return `${i.toString(36)}${partTag(split?.[0] ?? (picks[i] as string | undefined) ?? s.stock ?? '')}`
    })
    .filter(Boolean)
  const q = new URLSearchParams()
  if (base) q.set('p', base)
  if (base === 'combat' && weapon) q.set('w', weapon)
  if (changes.length) q.set('b', changes.join('.'))
  const mounted = Object.keys(bays)
    .map(Number)
    .filter((i) => bayTurret(d, i, bays))
    .sort((a, b) => a - b)
    .map((i) =>
      [`${i.toString(36)}${partTag(bays[i].t)}`, ...Object.entries(bays[i].g ?? {}).map(([j, slug]) => `${Number(j).toString(36)}${partTag(slug)}`)].join('-'),
    )
  if (mounted.length) q.set('m', mounted.join('.'))
  return q.toString()
}

// a link made on an older catalogue may name a part that no longer fits; that slot keeps the build's part.
// `bays` holds the link's turrets, absent when it adds none
export function readQuery(d: BuildData, q: URLSearchParams): { picks: Picks; base: ThemeKey | null; weapon?: GunKind; bays?: Bays } {
  const read = readBays(d, q.get('m') ?? '')
  const bays = Object.keys(read).length ? { bays: read } : {}
  const p = q.get('p') ?? q.get('t')
  // a profile that does not fit this ship (a hand-made link) is left out
  const base = THEMES.some((t) => t.key === p) && themeFit(d, p as ThemeKey).ok ? (p as ThemeKey) : null
  const raw = q.get('b') ?? ''
  // the first links spelled the whole slug: `0.mantis-gt-220-gatling-gun-3,2.genoa-power-2`
  if (/[-,]/.test(raw)) {
    const picks = legacy(d, raw)
    // their profile no longer matches if the catalogue moved since, so the changes stand alone
    return { picks, base: base && isTheme(d, picks, base) ? base : null, ...bays }
  }
  const w = q.get('w')
  const weapon = base === 'combat' ? gunKinds(d).find((k) => k === w) : undefined
  const picks: Picks = base ? themePicks(d, base, weapon ?? null) : {}
  for (const token of raw.split('.')) {
    if (token.length <= TAG) continue
    const cut = token.indexOf('_')
    if (cut > 0) {
      // a split slot has one tag per mount; a mount whose part no longer fits keeps the build's part
      const i = parseInt(token.slice(0, cut), 36)
      const s = d.slots[i]
      const tags = token.slice(cut + 1)
      if (!s || s.count < 2 || tags.length !== s.count * TAG) continue
      const was = partOf(d, d.slots, picks, i)?.slug ?? s.stock ?? ''
      picks[i] = Array.from({ length: s.count }, (_, u) => s.options.find((o) => partTag(o) === tags.slice(u * TAG, (u + 1) * TAG)) ?? was)
      continue
    }
    const i = parseInt(token.slice(0, -TAG), 36)
    const s = d.slots[i]
    const slug = s?.options.find((o) => partTag(o) === token.slice(-TAG))
    if (!s || !slug) continue
    if (slug === s.stock) delete picks[i]
    else picks[i] = slug
  }
  return weapon ? { picks, base, weapon, ...bays } : { picks, base, ...bays }
}

// a link's turrets; a bay, turret or gun that no longer fits is left out
function readBays(d: BuildData, raw: string): Bays {
  const bays: Bays = {}
  for (const token of raw.split('.')) {
    const [head, ...guns] = token.split('-')
    if (head.length <= TAG) continue
    const i = parseInt(head.slice(0, -TAG), 36)
    const tu = d.bays?.[i]?.turrets.find((x) => partTag(x.uuid) === head.slice(-TAG))
    if (!tu) continue
    const g: Record<number, string> = {}
    for (const x of guns) {
      if (x.length <= TAG) continue
      const j = parseInt(x.slice(0, -TAG), 36)
      const slug = tu.guns[j]?.options.find((o) => partTag(o) === x.slice(-TAG))
      if (slug && slug !== tu.guns[j].stock) g[j] = slug
    }
    bays[i] = Object.keys(g).length ? { t: tu.uuid, g } : { t: tu.uuid }
  }
  return bays
}

function legacy(d: BuildData, raw: string): Picks {
  const picks: Picks = {}
  for (const pair of raw.split(',')) {
    const dot = pair.indexOf('.')
    if (dot < 1) continue
    const i = Number(pair.slice(0, dot))
    const slug = pair.slice(dot + 1)
    const s = d.slots[i]
    if (s && slug !== s.stock && s.options.includes(slug)) picks[i] = slug
  }
  return picks
}

// the build is exactly what its profile proposes, nothing retouched
export const isTheme = (d: BuildData, picks: Picks, base: ThemeKey, weapon: GunKind | null = null) => {
  const from = themePicks(d, base, weapon)
  return d.slots.every((_, i) => same(d, picks, from, i))
}
