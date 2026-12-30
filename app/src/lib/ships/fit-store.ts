'use client'

import { useSyncExternalStore } from 'react'

// parts switched off on a ship page, shared by the cards (main column) and the power panel (side column).
// lives as long as the page, never saved

type Offs = Record<string, number>
const bySlug = new Map<string, Offs>()
const listeners = new Set<() => void>()
const EMPTY: Offs = {}

export function setFitOffs(slug: string, next: (o: Offs) => Offs) {
  bySlug.set(slug, next(bySlug.get(slug) ?? EMPTY))
  for (const l of listeners) l()
}

export function useFitOffs(slug: string): Offs {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => bySlug.get(slug) ?? EMPTY,
    () => EMPTY,
  )
}
