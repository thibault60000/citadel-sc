// shared by the browser's store and the server of the share page
import { RENAMED_SHIPS } from '../ships/url'
export type ShipOrigin = 'pledge' | 'jeu' | 'wikelo' | 'recompense' | 'autre'

export const ORIGIN_LABEL: Record<ShipOrigin, string> = {
  pledge: 'Pledge',
  jeu: 'Acheté en jeu',
  wikelo: 'Wikelo',
  recompense: 'Récompense',
  autre: 'Autre',
}

export interface FleetBuild {
  // the ship page's build query (p=…&b=…), without the leading ?
  q: string
  // « Combat », « Personnalisée »…
  label: string
  // parts changed from the factory build
  changes: number
}

export interface FleetShip {
  // unique in the fleet, since one may own two Cutlass
  id: string
  slug: string
  nickname: string
  origin: ShipOrigin | null
  build: FleetBuild | null
  // FleetYards paint slug, shown in the « Armada »
  paint?: string
  added: string
}

export interface Fleet {
  v: 1
  ships: FleetShip[]
}

const ORIGINS = Object.keys(ORIGIN_LABEL)

const cleanShip = (s: unknown): FleetShip | null => {
  if (!s || typeof s !== 'object') return null
  const x = s as Partial<FleetShip>
  if (typeof x.slug !== 'string' || !x.slug) return null
  // a renamed ship takes the new slug and drops its build, which named the old ship's slots
  const slug = RENAMED_SHIPS[x.slug] ?? x.slug
  const b = slug === x.slug ? x.build : null
  return {
    id: typeof x.id === 'string' && x.id ? x.id : newId(),
    slug,
    nickname: typeof x.nickname === 'string' ? x.nickname.slice(0, 40) : '',
    origin: ORIGINS.includes(x.origin as string) ? (x.origin as ShipOrigin) : null,
    build:
      b && typeof b === 'object' && typeof b.q === 'string'
        ? { q: b.q, label: typeof b.label === 'string' ? b.label : 'Personnalisée', changes: Number(b.changes) || 0 }
        : null,
    ...(typeof x.paint === 'string' && /^[\w-]{1,60}$/.test(x.paint) ? { paint: x.paint } : {}),
    added: typeof x.added === 'string' ? x.added : new Date().toISOString(),
  }
}

export const cleanFleet = (v: unknown): Fleet => {
  const list = v && typeof v === 'object' && Array.isArray((v as Fleet).ships) ? (v as Fleet).ships : []
  return { v: 1, ships: list.map(cleanShip).filter((s): s is FleetShip => Boolean(s)) }
}

export const newId = () => Math.random().toString(36).slice(2, 10)
