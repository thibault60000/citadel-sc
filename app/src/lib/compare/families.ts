// shared by the server and the browser; a family only compares with itself
import type { CompareKind, CompareRef, CompareTier } from './types'
import { shipUrlSlug } from '@/lib/ships/url'

export type CompareGroupId = 'ships' | 'weapons' | 'armor' | 'parts' | 'mining'

export const COMPARE_GROUPS: { id: CompareGroupId; label: string; icon: 'i-ship' | 'i-target' | 'i-helmet' | 'i-chip' | 'i-pick' }[] = [
  { id: 'ships', label: 'Vaisseaux', icon: 'i-ship' },
  { id: 'weapons', label: 'Armes', icon: 'i-target' },
  { id: 'armor', label: 'Armures', icon: 'i-helmet' },
  { id: 'parts', label: 'Composants', icon: 'i-chip' },
  { id: 'mining', label: 'Matériel de minage', icon: 'i-pick' },
]

export interface CompareFamily {
  // `<kind>-<family>`
  id: string
  group: CompareGroupId
  label: string
  count: number
}

export interface CompareOption extends CompareRef {
  sub: string | null
  tier?: CompareTier
  facets?: [string, string][]
}

// items of a family on sale at one place
export interface CompareLot {
  family: CompareFamily
  // item key -> price
  prices: Record<string, number>
}

export const famKey = (r: { kind: CompareKind; family: string }) => `${r.kind}-${r.family}`

export function groupOf(kind: CompareKind, family: string): CompareGroupId {
  if (kind === 'ship') return 'ships'
  if (kind === 'part') return 'parts'
  if (kind === 'mining') return 'mining'
  return family === 'weapon' ? 'weapons' : 'armor'
}

// ship parts have no page
export function refHref(r: CompareRef): string | null {
  const slug = r.key.slice(r.key.indexOf(':') + 1)
  if (r.kind === 'ship') return `/ships/${shipUrlSlug(slug)}`
  if (r.kind === 'gear') return `/gear/${slug}`
  if (r.kind === 'mining') return `/mining/gear/${slug}`
  return null
}

// "Armures · Casque" -> "Casque" inside the Armures group
export const shortLabel = (label: string) => label.split(' · ').pop() ?? label

// groups shown first in the picker
export function groupsForPath(path: string): CompareGroupId[] {
  if (path.startsWith('/ships')) return ['ships', 'parts']
  if (path.startsWith('/weapons')) return ['weapons', 'armor']
  if (path.startsWith('/gear')) return ['armor', 'weapons']
  if (path.startsWith('/mining')) return ['mining']
  return []
}
