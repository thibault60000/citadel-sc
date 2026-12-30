// the ship a store name stands for ("Avenger Stalker" is the Aegis one, "Polaris" the plain Polaris and not its
// Collector variant). Exact name first, then the one name ending with it; a tie is no match, since a wrong ship would
// corrupt every price built on it
interface Named {
  slug: string
  name: string
  nameEn: string
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

// the store puts the insurance length in some names, upgrades included ("Galaxy - 10 Year",
// "600i Touring Upgrade - 10 Year" -> "Galaxy", "600i Touring")
/** @public used by the data repo (la-citadelle-donnees) */
export const storeShipName = (name: string) =>
  name
    .trim()
    .replace(/\s+-\s+(\d+\s+(year|month)s?|lti)$/i, '')
    .replace(/\s*-?\s*(ship )?upgrade$/i, '')
    .trim()

// for the promotion card (sheet and picture)
export const promoShip = <T extends Named>(p: { name: string; kind: string }, list: T[]): T | null =>
  p.kind === 'ship' || p.kind === 'upgrade' ? matchShip(storeShipName(p.name), list) : null

export function matchShip<T extends Named>(storeName: string, list: T[]): T | null {
  const n = norm(storeName.replace(/\s*-?\s*(ship )?upgrade$/i, ''))
  if (!n) return null
  const names = (s: T) => [norm(s.nameEn), norm(s.name)]
  const exact = list.filter((s) => names(s).some((x) => x === n))
  if (exact.length === 1) return exact[0]
  const ends = list.filter((s) => names(s).some((x) => x.endsWith(n)))
  if (ends.length === 1) return ends[0]
  const pool = exact.length ? exact : ends
  if (!pool.length) return null
  // several matches: take the one named just maker plus store name, nothing after
  const shortest = Math.min(
    ...pool.map((s) =>
      Math.min(
        ...names(s)
          .filter((x) => x.endsWith(n))
          .map((x) => x.length),
      ),
    ),
  )
  const top = pool.filter((s) => names(s).some((x) => x.endsWith(n) && x.length === shortest))
  return top.length === 1 ? top[0] : null
}
