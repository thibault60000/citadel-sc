import type { Slot } from '@/lib/ships/upgrades'
import { currentLang } from '@/i18n/runtime'

// fetched once on first opening (/api/upgrades/<slug>) instead of shipping with the page
const loaded = new Map<string, Promise<Slot[]>>()
export function loadSlots(slug: string): Promise<Slot[]> {
  if (!loaded.has(slug))
    loaded.set(
      slug,
      fetch(`/api/${currentLang()}/upgrades/${encodeURIComponent(slug)}`)
        .then((r) => {
          if (r.ok) return r.json() as Promise<Slot[]>
          // transient errors (429, 500) are not cached, so the next opening retries
          loaded.delete(slug)
          return []
        })
        .catch(() => {
          loaded.delete(slug)
          return []
        }),
    )
  return loaded.get(slug)!
}
