import { compact, num } from '../ui'
import { t } from '../../i18n/runtime'
import type { Ship } from './types'

// ranks a ship among similar ones, widening the pool when it is too thin

// stats of the at-a-glance band on the ship page
export type GlanceKey = 'dps' | 'shield' | 'hull' | 'scm' | 'max' | 'agility' | 'cargo' | 'ore' | 'quantum' | 'price' | 'claim'

interface StatDef {
  label: string
  unit: string
  // lower is better (price, claim time, signatures)
  low?: boolean
  // "plus rapide que 72 % des…"
  verb: string
  get: (s: Ship) => number | null | undefined
}

const GLANCE: Record<GlanceKey, StatDef> = {
  dps: { label: 'Puissance de feu', unit: 'DPS', verb: 'plus de feu que', get: (s) => (s.dps.pilot ?? 0) + (s.dps.turret ?? 0) },
  shield: { label: 'Bouclier', unit: 'PV', verb: 'plus de bouclier que', get: (s) => s.shield?.hp },
  hull: { label: 'Coque', unit: 'PV', verb: 'plus solide que', get: (s) => s.hull },
  scm: { label: 'Vitesse SCM', unit: 'm/s', verb: 'plus rapide que', get: (s) => s.speed?.scm },
  max: { label: 'Vitesse max', unit: 'm/s', verb: 'plus rapide en pointe que', get: (s) => s.speed?.max },
  agility: { label: 'Maniabilité', unit: '°/s', verb: 'plus agile que', get: (s) => s.agility?.pitch },
  cargo: { label: 'Cargo', unit: 'SCU', verb: 'plus de soute que', get: (s) => s.cargo },
  ore: { label: 'Minerai', unit: 'SCU', verb: 'plus de minerai que', get: (s) => s.ore },
  quantum: { label: 'Saut quantique', unit: 'km/s', verb: 'saute plus vite que', get: (s) => (s.quantum?.speed ? s.quantum.speed / 1000 : null) },
  price: { label: 'Prix en jeu', unit: 'aUEC', low: true, verb: 'moins cher que', get: (s) => s.buy[0]?.price },
  claim: { label: 'Assurance', unit: 'min', low: true, verb: 'revient plus vite que', get: (s) => s.insurance?.claim },
}

// most relevant first; the band shows the first eight a ship has
const ORDER: Record<string, GlanceKey[]> = {
  Combat: ['dps', 'shield', 'hull', 'scm', 'agility', 'max', 'quantum', 'cargo'],
  Transporter: ['cargo', 'scm', 'shield', 'hull', 'quantum', 'dps', 'max', 'agility'],
  Industrial: ['ore', 'cargo', 'shield', 'hull', 'scm', 'quantum', 'dps', 'agility'],
  Exploration: ['quantum', 'scm', 'cargo', 'shield', 'hull', 'dps', 'max', 'agility'],
  Competition: ['scm', 'max', 'agility', 'dps', 'shield', 'hull', 'quantum', 'cargo'],
}
const DEFAULT_ORDER: GlanceKey[] = ['dps', 'shield', 'hull', 'scm', 'max', 'agility', 'cargo', 'quantum']

// a missing value and a zero both mean "nothing to show"
function value(v: number | null | undefined): number | null {
  return v != null && Number.isFinite(v) && v > 0 ? v : null
}

function formatStat(key: GlanceKey, v: number | null | undefined): string {
  if (value(v) == null) return '—'
  if (key === 'claim') return duration(v)
  if (key === 'price' || key === 'shield' || key === 'hull' || key === 'dps') return compact(v)
  return num(v)
}

// minutes as the game shows them (8,2 min, 3 h 19)
export function duration(m: number | null | undefined): string {
  if (!m) return '—'
  if (m < 60) return `${num(m, 1)} min`
  const r = Math.round(m % 60)
  return `${Math.floor(m / 60)} h ${String(r).padStart(2, '0')}`
}

// ---------------------------------------------------------------- groups --

// careers that read as one family when ranking
const FAMILY: Record<string, string> = {
  Destroyer: 'Combat',
  Gunship: 'Combat',
  'Snub Fighter': 'Combat',
  Multi: 'Multi-Role',
  Generalist: 'Multi-Role',
  Transport: 'Transporter',
  'Ground Vehicle': 'Ground',
}
const family = (s: Ship) => (s.career ? (FAMILY[s.career] ?? s.career) : null)

// plural noun of a career; {k} is "vaisseaux" or "véhicules"
const NOUN: Record<string, string> = {
  Combat: '{k} de combat',
  Transporter: 'transporteurs',
  Industrial: '{k} industriels',
  Exploration: '{k} d’exploration',
  Support: '{k} de soutien',
  Competition: '{k} de course',
  'Multi-Role': '{k} polyvalents',
  Starter: '{k} de débutant',
  Ground: 'véhicules terrestres',
}
const KIND: Record<Ship['kind'], string> = { ship: 'vaisseaux', ground: 'véhicules terrestres', gravlev: 'motos antigrav' }
// some size adjectives go before the noun, others after
const SIZE_BEFORE: Record<number, string> = { 1: 'très petits', 2: 'petits', 4: 'grands', 5: 'très grands' }
const SIZE_AFTER: Record<number, string> = { 3: 'moyens', 6: 'capitaux' }

function groupName(s: Ship, withCareer: boolean, withSize: boolean): string {
  const kind = t(KIND[s.kind])
  const c = family(s)
  let noun = withCareer && c && NOUN[c] ? t(NOUN[c], { k: s.kind === 'ship' ? t('vaisseaux') : t('véhicules') }) : kind
  if (s.kind === 'ship' && c === 'Ground') noun = kind
  if (!withSize || !s.size) return noun
  if (SIZE_BEFORE[s.size]) return t('{size} {noun}', { size: t(SIZE_BEFORE[s.size]), noun })
  return SIZE_AFTER[s.size] ? t('{noun} {size}', { noun, size: t(SIZE_AFTER[s.size]) }) : noun
}

// below this a percentage means little, so widen the pool
const MIN_POOL = 6

export interface Standing {
  // share of the others it beats, 0..1
  pct: number
  // bar position; ties count half, so a shared first place still reads as the top
  bar: number
  // 1 is the best
  rank: number
  of: number
  tied: boolean
  // "petits vaisseaux de combat"
  group: string
}

// narrowest pool first
function pools(all: Ship[], s: Ship): { ships: Ship[]; group: string }[] {
  const kin = all.filter((x) => x.kind === s.kind)
  const sized = s.kind === 'ship' && Boolean(SIZE_BEFORE[s.size ?? 0] ?? SIZE_AFTER[s.size ?? 0])
  const out: { ships: Ship[]; group: string }[] = []
  if (sized) out.push({ ships: kin.filter((x) => family(x) === family(s) && x.size === s.size), group: groupName(s, true, true) })
  if (sized) out.push({ ships: kin.filter((x) => x.size === s.size), group: groupName(s, false, true) })
  if (family(s)) out.push({ ships: kin.filter((x) => family(x) === family(s)), group: groupName(s, true, false) })
  out.push({ ships: kin, group: t(KIND[s.kind]) })
  return out
}

function place(v: number, pool: number[], low = false) {
  const better = pool.filter((x) => (low ? x < v : x > v)).length
  const worse = pool.filter((x) => (low ? x > v : x < v)).length
  // the pool holds the ship itself
  const others = pool.length - 1
  const ties = others - better - worse
  return {
    pct: others > 0 ? worse / others : 1,
    bar: others > 0 ? (better ? (worse + ties / 2) / others : 1) : 1,
    rank: better + 1,
    of: pool.length,
    tied: ties > 0,
  }
}

export function standing(all: Ship[], s: Ship, get: (x: Ship) => number | null | undefined, low = false): Standing | null {
  const v = value(get(s))
  if (v == null) return null
  const ps = pools(all, s)
  for (const [i, p] of ps.entries()) {
    const pool = p.ships.map((x) => value(get(x))).filter((x): x is number => x != null)
    if (pool.length < MIN_POOL && i < ps.length - 1) continue
    if (pool.length < 2) return null
    return { ...place(v, pool, low), group: p.group }
  }
  return null
}

// "3e sur 50" on hover
export const placeText = (st: Standing) => (st.rank === 1 ? t('1er sur {of}', { of: st.of }) : t('{rank}e sur {of}', { rank: st.rank, of: st.of }))

// "plus rapide que 72 % des petits vaisseaux de combat"
export function standingText(st: Standing, verb: string): string {
  const group = st.group
  if (st.rank === 1) return st.tied ? t('N°1 ex aequo des {group}', { group }) : t('N°1 des {group}', { group })
  if (st.pct === 0) return st.tied ? t('Dans le bas du classement des {group}', { group }) : t('En bas du classement des {group}', { group })
  const v = t(verb)
  return t('{verb} {pct} % des {group}', { verb: `${v.charAt(0).toUpperCase()}${v.slice(1)}`, pct: Math.round(st.pct * 100), group })
}

// ----------------------------------------------------------------- band --

export interface GlanceStat {
  key: GlanceKey
  label: string
  unit: string
  value: number
  shown: string
  low: boolean
  verb: string
  standing: Standing | null
  // the parts of a sum, the axis of an angle
  detail?: string
}

export function glance(all: Ship[], s: Ship, max = 8): GlanceStat[] {
  const order = ORDER[family(s) ?? ''] ?? DEFAULT_ORDER
  const keys = [...order, ...DEFAULT_ORDER.filter((k) => !order.includes(k)), 'price', 'claim'] as GlanceKey[]
  const detail: Partial<Record<GlanceKey, string | undefined>> = {
    dps: s.dps.turret ? t('pilote {pilot} · tourelles {turret}', { pilot: compact(s.dps.pilot), turret: compact(s.dps.turret) }) : undefined,
    agility: s.agility ? t('en tangage') : undefined,
    shield: s.shield?.regen ? `+${compact(s.shield.regen)} PV/s` : undefined,
  }
  const out: GlanceStat[] = []
  for (const key of keys) {
    const d = GLANCE[key]
    const v = value(d.get(s))
    if (v == null || out.some((x) => x.key === key)) continue
    out.push({
      key,
      label: t(d.label),
      unit: d.unit,
      value: v,
      shown: formatStat(key, v),
      low: Boolean(d.low),
      verb: t(d.verb),
      standing: standing(all, s, d.get, d.low),
      detail: detail[key],
    })
    if (out.length >= max) break
  }
  return out
}
