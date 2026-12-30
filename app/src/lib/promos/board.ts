// pure view logic of the promotions page (names, groups, card figures, sorts), read by the client board
import { daysOf } from './track'
import type { Promo, PromoKind } from './types'
import { msg } from '@/i18n/runtime'

// "Star Citizen First Flight Pack" -> "SC First Flight Pack", the game's full name stays out of our texts
const promoName = (name: string) => name.replace(/^Star Citizen\b/i, 'SC')

export const KIND_LABEL: Record<PromoKind, string> = {
  ship: msg('Vaisseau'),
  upgrade: msg('Upgrade'),
  pack: msg('Pack'),
  package: msg('Pack de jeu'),
  paint: msg('Peinture'),
  addon: msg('Add-on'),
  gear: msg('Équipement'),
}

// in page order, each with a one-line hint
export const GROUPS: { kind: PromoKind; title: string; hint: string }[] = [
  { kind: 'ship', title: msg('Vaisseaux'), hint: msg('Le vaisseau seul, au prix de l’offre') },
  { kind: 'upgrade', title: msg('Upgrades (CCU)'), hint: msg('Pour passer d’un vaisseau à un autre') },
  { kind: 'pack', title: msg('Packs'), hint: msg('Plusieurs vaisseaux ou objets ensemble') },
  { kind: 'package', title: msg('Packs de jeu'), hint: msg('Le jeu avec un vaisseau de départ') },
  { kind: 'paint', title: msg('Peintures (skins)'), hint: msg('Livrées pour tes vaisseaux') },
  { kind: 'addon', title: msg('Add-ons'), hint: msg('Kits d’armes et de carrosserie') },
  { kind: 'gear', title: msg('Équipement'), hint: msg('Armures, tenues et accessoires') },
]

// ----------------------------------------------------------- the board --

// plain data, since it crosses from the server page to the client board
export interface PromoView {
  id: string
  name: string
  kind: PromoKind
  warbond: boolean
  price: number
  base: number | null
  percent: number | null
  // dollars off
  saved: number | null
  store: string
  // ship sheet for a ship or an upgrade to one; the picture is the ship's, else the store's
  slug: string | null
  image: string | null
  days: number
  // false when already on sale at the first scan, so the real start is earlier
  exact: boolean
  start: string
}

export function promoView(p: Promo, ship: { slug: string; image: string | null } | null, now: Date): PromoView {
  return {
    id: p.id,
    name: promoName(p.name),
    kind: p.kind,
    warbond: p.warbond,
    price: p.price,
    base: p.base,
    percent: p.percent,
    saved: p.base && p.base > p.price ? Math.round((p.base - p.price) * 100) / 100 : null,
    store: p.url ? `https://robertsspaceindustries.com/en${p.url}` : '',
    slug: p.kind === 'ship' || p.kind === 'upgrade' ? (ship?.slug ?? null) : null,
    image: (p.kind === 'ship' || p.kind === 'upgrade' ? ship?.image : null) ?? p.image ?? null,
    days: daysOf(p, now),
    exact: p.startExact,
    start: p.start,
  }
}

export type PromoSort = 'deal' | 'price' | 'new'

// best deals (biggest percentage, then most dollars off), cheapest or newest first
export function sortPromos(list: PromoView[], by: PromoSort): PromoView[] {
  const name = (a: PromoView, b: PromoView) => a.name.localeCompare(b.name)
  const cmp: Record<PromoSort, (a: PromoView, b: PromoView) => number> = {
    deal: (a, b) => (b.percent ?? 0) - (a.percent ?? 0) || (b.saved ?? 0) - (a.saved ?? 0) || Number(b.warbond) - Number(a.warbond) || name(a, b),
    price: (a, b) => a.price - b.price || name(a, b),
    new: (a, b) => b.start.localeCompare(a.start) || name(a, b),
  }
  return [...list].sort(cmp[by])
}
