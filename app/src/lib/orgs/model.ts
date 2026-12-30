// org shapes shared by the server and the pages, and the checks every value passes before it is written.
// Pure, no database or browser API
import { KIND, type SearchKind } from '../search/match'
import { msg } from '@/i18n/runtime'

// what a rank can be allowed to do. The founder's rank has them all and cannot be changed
export const PERMS = ['edit', 'ranks', 'invite', 'kick', 'events', 'requests', 'validate'] as const
export type Perm = (typeof PERMS)[number]

export const PERM_LABEL: Record<Perm, { label: string; hint: string }> = {
  edit: { label: msg('Modifier l’organisation'), hint: msg('Nom, tag, logo, bannière, description et liens') },
  ranks: { label: msg('Gérer les rangs'), hint: msg('Créer, renommer et ordonner les rangs sous le sien, et changer le rang d’un membre') },
  invite: { label: msg('Inviter'), hint: msg('Créer et retirer des liens d’invitation') },
  kick: { label: msg('Exclure'), hint: msg('Retirer un membre de rang inférieur (jamais le fondateur)') },
  events: { label: msg('Gérer les événements'), hint: msg('Créer, modifier et annuler les événements de l’orga') },
  requests: { label: msg('Gérer les demandes'), hint: msg('Ouvrir, modifier et clore les demandes de l’orga') },
  validate: { label: msg('Valider les apports'), hint: msg('Confirmer qu’un apport a bien été remis') },
}

export const isPerm = (p: unknown): p is Perm => typeof p === 'string' && (PERMS as readonly string[]).includes(p)

// ------------------------------------------------------------------ links to the game --
// a game thing as the site search gives it (kind, name, page, picture)
export interface GameLink {
  k: SearchKind
  t: string
  h: string
  i: string | null
}

const INTERNAL = /^\/(?!\/)[A-Za-z0-9\-._~%/?=&#+]*$/
export function cleanLink(v: unknown): GameLink | null {
  if (!v || typeof v !== 'object') return null
  const x = v as Partial<GameLink>
  if (typeof x.k !== 'string' || !(x.k in KIND)) return null
  if (typeof x.t !== 'string' || !x.t.trim() || x.t.length > 120) return null
  if (typeof x.h !== 'string' || x.h.length > 200 || !INTERNAL.test(x.h)) return null
  const i = typeof x.i === 'string' && x.i.length < 300 && INTERNAL.test(x.i) ? x.i : null
  return { k: x.k as SearchKind, t: x.t.trim(), h: x.h, i }
}

// fleets and blueprint lists hold these slugs
export const linkSlug = (l: GameLink | null | undefined, kind: 'ship' | 'blueprint'): string | null => {
  if (!l || l.k !== kind) return null
  const m = l.h.match(kind === 'ship' ? /^\/ships\/([^/?#]+)/ : /^\/crafting\/([^/?#]+)/)
  return m ? decodeURIComponent(m[1]) : null
}

// ------------------------------------------------------------------ texts --
export const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim().slice(0, max) : '')
export const line = (v: unknown, max: number): string => text(v, max).replace(/\s+/g, ' ')

// https only, shown as an outside link
export function cleanUrl(v: unknown, discord = false): string | null {
  const s = line(v, 300)
  if (!s) return null
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    if (discord && !/(^|\.)(discord\.gg|discord\.com|discordapp\.com)$/i.test(u.hostname)) return null
    u.protocol = 'https:'
    return u.toString()
  } catch {
    return null
  }
}

// shown in brackets as in the game; letters and digits, upper case
export const cleanTag = (v: unknown): string =>
  line(v, 10)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6)

export function slugify(name: string): string {
  return (
    name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'orga'
  )
}

// ------------------------------------------------------------------ events --
export const EVENT_KINDS = ['combat', 'minage', 'recuperation', 'commerce', 'transport', 'exploration', 'course', 'social', 'autre'] as const
export type EventKind = (typeof EVENT_KINDS)[number]
export const EVENT_KIND_LABEL: Record<EventKind, string> = {
  combat: msg('Combat'),
  minage: msg('Minage'),
  recuperation: msg('Récupération'),
  commerce: msg('Commerce'),
  transport: msg('Transport'),
  exploration: msg('Exploration'),
  course: msg('Course'),
  social: msg('Sortie entre membres'),
  autre: msg('Autre'),
}
export const isEventKind = (k: unknown): k is EventKind => typeof k === 'string' && (EVENT_KINDS as readonly string[]).includes(k)

// a game thing (ship, gear, place…) or a plain line
export const REQ_TYPES = ['ship', 'gear', 'item', 'place', 'skill', 'other'] as const
export type ReqType = (typeof REQ_TYPES)[number]
export const REQ_TYPE_LABEL: Record<ReqType, string> = {
  ship: msg('Vaisseau'),
  gear: msg('Équipement'),
  item: msg('Objet'),
  place: msg('Position'),
  skill: msg('Savoir-faire'),
  other: msg('Autre'),
}
export interface Requirement {
  type: ReqType
  link: GameLink | null
  note: string
}
export interface Slot {
  id: string
  name: string
  // 0 = no limit
  size: number
}

export type Rsvp = 'yes' | 'maybe' | 'no'
export const isRsvp = (v: unknown): v is Rsvp => v === 'yes' || v === 'maybe' || v === 'no'

export function reqTypeOf(k: SearchKind | undefined): ReqType {
  if (!k) return 'other'
  if (k === 'ship' || k === 'part') return k === 'ship' ? 'ship' : 'gear'
  if (k === 'weapon' || k === 'armor' || k === 'set' || k === 'mining' || k === 'blueprint') return 'gear'
  if (k === 'place' || k === 'body' || k === 'zone') return 'place'
  return 'item'
}

export function cleanRequirements(v: unknown): Requirement[] {
  if (!Array.isArray(v)) return []
  const out: Requirement[] = []
  for (const r of v.slice(0, 20)) {
    if (!r || typeof r !== 'object') continue
    const x = r as Partial<Requirement>
    const link = cleanLink(x.link)
    const note = line(x.note, 200)
    if (!link && !note) continue
    const type = (REQ_TYPES as readonly string[]).includes(x.type as string) ? (x.type as ReqType) : reqTypeOf(link?.k)
    out.push({ type, link, note })
  }
  return out
}

export function cleanSlots(v: unknown): Slot[] {
  if (!Array.isArray(v)) return []
  const out: Slot[] = []
  const seen = new Set<string>()
  for (const s of v.slice(0, 12)) {
    if (!s || typeof s !== 'object') continue
    const x = s as Partial<Slot>
    const name = line(x.name, 40)
    if (!name) continue
    let id = typeof x.id === 'string' && /^[a-z0-9]{1,12}$/.test(x.id) ? x.id : Math.random().toString(36).slice(2, 10)
    while (seen.has(id)) id = Math.random().toString(36).slice(2, 10)
    seen.add(id)
    out.push({ id, name, size: Math.max(0, Math.min(200, Math.round(Number(x.size) || 0))) })
  }
  return out
}

// ------------------------------------------------------------------ requests --
export const UNITS = ['SCU', 'u', 'aUEC'] as const
export type Unit = (typeof UNITS)[number]
export const UNIT_LABEL: Record<Unit, string> = { SCU: 'SCU', u: msg('unités'), aUEC: 'aUEC' }
export const isUnit = (u: unknown): u is Unit => typeof u === 'string' && (UNITS as readonly string[]).includes(u)

// derived from the thing a request asks for
export const REQUEST_GROUPS = ['ore', 'part', 'commodity', 'gear', 'craft', 'other'] as const
export type RequestGroup = (typeof REQUEST_GROUPS)[number]
export const REQUEST_GROUP_LABEL: Record<RequestGroup, string> = {
  ore: msg('Minerais'),
  part: msg('Composants'),
  commodity: msg('Marchandises'),
  gear: msg('Équipement'),
  craft: msg('Fabrication'),
  other: msg('Autres'),
}
export function requestGroup(k: SearchKind | undefined): RequestGroup {
  if (k === 'ore') return 'ore'
  if (k === 'part' || k === 'mining') return 'part'
  if (k === 'commodity' || k === 'item' || k === 'wikelo') return 'commodity'
  if (k === 'weapon' || k === 'armor' || k === 'set' || k === 'ship') return 'gear'
  if (k === 'blueprint' || k === 'material') return 'craft'
  return 'other'
}
// the colour of the section the thing lives in (design/HANGAR.md, rule 2)
export const GROUP_TONE: Record<RequestGroup, string> = {
  ore: 'var(--amber-ink)',
  part: 'var(--blue-ink)',
  commodity: 'var(--amber-ink)',
  gear: 'var(--violet-ink)',
  craft: 'var(--violet-ink)',
  other: 'var(--ink-2)',
}

export const ORG_LIMITS = { name: 48, description: 1500, eventTitle: 80, eventText: 4000, requestTitle: 80, requestNote: 600 }

export const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 16)
