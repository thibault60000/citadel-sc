import type { Ship } from '../ships/types'
import type { CargoFile, ShipCargo } from '../ships/cargo'
import { conceptShip, isConcept } from '../ships/concepts'
import { classKey, type FleetyardsShipRow } from '../ships/crosscheck'
import { sameCareer, sameMakers } from '../ships/same-names'
import { renamedShip, shipUrlSlug } from '../ships/url'
import { currentLang } from '@/i18n/runtime'
import { shipRole } from '../text'
import { fill, snapshot } from './snapshot'
import { contractImage, wikelo } from './wikelo'

export type { Ship } from '../ships/types'

// words only the game's French ship names use
const FRENCH_NAME = /\b(Spécial|Module de commande|Intercepteur)\b/

export function ships(): Ship[] {
  return snapshot<Ship[]>('ships.json', [], (all) => {
    for (const s of all) {
      // only the refresh needs to know where a missing value came from
      delete s.filled
      s.role = shipRole(s.role)
      s.career = sameCareer(s.career)
      if (s.manufacturer === 'Unknown') s.manufacturer = 'Constructeur inconnu'
      // a ship the game files tie to a patch is flyable, whatever its status still says (the Liberator, "in-concept"
      // a few days after 4.10.3)
      if (isConcept(s) && s.release?.patch) s.status = 'flight-ready'
      // names the game's French translation changes ("… Spécial Guerre Wikelo") stay English in the other languages;
      // read at render time since the snapshot is shared by every language
      if (s.nameEn && s.nameEn !== s.name && FRENCH_NAME.test(s.name)) {
        const fr = s.name
        const en = s.nameEn
        Object.defineProperty(s, 'name', { get: () => (currentLang() === 'fr' ? fr : en), enumerable: true, configurable: true })
      }
    }
    sameMakers(all)
    // an edition with no picture ("Cutlass Black PYAM Exec", "ATLS Orange Line") takes its fill picture, else its hull's
    // (the ship with the longest name it starts with)
    for (const s of all) {
      if (s.images.length) continue
      const own = fill('ship', s.slug)
      // names with and without their maker ("Argo ATLS" / "ATLS Cool Metal Color")
      const bare = (x: Ship) => x.nameEn.replace(/^\S+\s+/, '')
      const hull = own
        ? null
        : all
            .filter(
              (o) =>
                o !== s &&
                o.images.length &&
                [s.nameEn, s.name, bare(s)].some((n) => n.startsWith(`${o.nameEn} `) || n.startsWith(`${o.name} `) || n.startsWith(`${bare(o)} `)),
            )
            .sort((a, b) => b.nameEn.length - a.nameEn.length)[0]
      const pic = own ?? hull?.images[0]
      if (pic) s.images = [pic]
    }
    return all
  })
}

// by slug or by URL slug (/ships/anvil-arrow for anvl-arrow, lib/ships/url.ts)
export function ship(slug: string): Ship | undefined {
  const all = ships()
  const found = all.find((s) => s.slug === slug) ?? all.find((s) => shipUrlSlug(s.slug) === slug)
  if (found) return found
  // a renamed ship resolves to its replacement
  const now = renamedShip(slug)
  return now ? all.find((s) => s.slug === now) : undefined
}

// ships sold but not in the game yet, kept out of ships() because its readers (comparisons, rankings, routes) expect
// the game's figures. A ship that reaches the game leaves this list
let concepts: Ship[] | null = null
export function conceptShips(): Ship[] {
  if (concepts) return concepts
  const all = ships()
  const inGame = new Set(all.map((s) => classKey(s.className)))
  const rows = snapshot<{ ships: FleetyardsShipRow[] }>('fleetyards-ships.json', { ships: [] }).ships
  concepts = rows
    .filter((r) => r.concept && !inGame.has(classKey(r.className)))
    .map((r) => conceptShip(r, all))
    .sort((a, b) => a.name.localeCompare(b.name))
  return concepts
}

// by slug or by URL slug
export function concept(slug: string): Ship | undefined {
  return conceptShips().find((s) => s.slug === slug || shipUrlSlug(s.slug) === slug)
}

// the ship matrix says "Avenger Stalker", the game "Aegis Avenger Stalker"
export function shipPledgePath(s: Ship): string | null {
  const rows = snapshot<{ name: string; url?: string | null }[]>('ship-matrix.json', [])
  const key = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '')
  const find = (x: Ship) => rows.find((r) => r.url && [x.nameEn, x.nameEn.replace(/^\S+\s+/, '')].some((n) => key(n) === key(r.name)))
  return (find(s) ?? find(baseShip(s.nameEn) ?? s))?.url ?? null
}

// UEX's id is the only way to its ship page ("Aegis Avenger Stalker" -> 26); null for what it does not sell
export function uexVehicleId(s: Ship): number | null {
  const rows = snapshot<{ name: string; id: number }[]>('uex-vehicles.json', [])
  const key = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '')
  const find = (x: Ship) => rows.find((r) => key(r.name) === key(x.nameEn))
  return (find(s) ?? find(baseShip(s.nameEn) ?? s))?.id ?? null
}

export function shipImage(s: Ship): string | null {
  if (s.images[0]) return s.images[0]
  // wikelo specials have no picture: use the contract's, else the base hull's
  const c = wikelo().contracts.find((x) => x.rewards.some((r) => r.name === s.nameEn))
  return (c && contractImage(c)) ?? baseShip(s.nameEn)?.images[0] ?? null
}

// "Drake Golem Wikelo Work Special" -> "Drake Golem"
export function baseShip(nameEn: string): Ship | undefined {
  const base = nameEn.replace(/\s+Wikelo\b.*$/i, '').trim()
  if (base === nameEn) return undefined
  return ships().find((s) => s.nameEn === base)
}

// crate sizes each hold accepts and how many fit
function cargo(): CargoFile {
  return snapshot<CargoFile>('cargo.json', { ships: {} })
}

export const shipCargo = (slug: string): ShipCargo | undefined => cargo().ships[slug]

// community screenshots with author and licence
export interface ShipShot {
  src: string
  page: string
  author: string
  authorUrl: string | null
  license: string
  licenseUrl: string | null
  caption: string | null
}
// "Cutlass Black in SelfLand - Above" -> "Au sol · vue de dessus"
const ANGLE: [RegExp, string][] = [
  [/rear above/i, 'vue arrière plongeante'],
  [/front port|front starboard/i, 'vue avant de trois quarts'],
  [/rear port|rear starboard/i, 'vue arrière de trois quarts'],
  [/\babove\b/i, 'vue de dessus'],
  [/\bbelow\b/i, 'vue de dessous'],
  [/\bfront\b/i, 'vue de face'],
  [/\brear\b/i, 'vue arrière'],
  [/\bport\b/i, 'flanc bâbord'],
  [/\bstarboard\b/i, 'flanc tribord'],
  [/isometric/i, 'vue de trois quarts'],
]
function shotCaption(c: string | null): string | null {
  if (!c) return null
  const where = /selfland|landed|hangar|parked/i.test(c) ? 'Posé' : /in space|flying|flight|in orbit/i.test(c) ? 'En vol' : null
  const angle = ANGLE.find(([re]) => re.test(c))?.[1] ?? null
  return [where, angle].filter(Boolean).join(' · ') || null
}
export function shipGallery(slug: string): ShipShot[] {
  return (snapshot<Record<string, ShipShot[]>>('ship-gallery.json', {})[slug] ?? []).map((x) => ({
    ...x,
    author: x.author === 'Contributeur du wiki' ? 'Contributeur anonyme' : x.author,
    caption: shotCaption(x.caption),
  }))
}
