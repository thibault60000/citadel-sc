// snapshot shop lists -> cart offers placed on the star map (server only)
import { starmap } from '../data'
import { placeRef } from '../links'
import { posOf } from '../play/catalog-spots'
import type { CartOffer } from './types'

interface Shop {
  place: string
  system: string | null
  price: number
  shop?: string | null
}

// shop tables often glue the shop to the place ("Guns Ruin", "Weapons & Armor PSSL"): drop words from the
// front until the star map knows the rest
const PSS: Record<string, string> = { A: 'Alpha', D: 'Delta', L: 'Lambda', T: 'Theta' }

function resolve(place: string, system: string) {
  const words = place.replace(/\bPSS([ADLT])\b/, (_, l: string) => `People's Service Station ${PSS[l]}`).split(/\s+/)
  for (let i = 0; i < words.length; i += 1) {
    const name = words.slice(i).join(' ')
    const ref = placeRef(name, system)
    if (ref) return { name, ref }
  }
  // short place names, "Everus" for Everus Harbor, "Grim" for GrimHEX
  const sys = system.toLowerCase()
  const places = starmap().places.filter((p) => p.system.toLowerCase() === sys)
  for (let i = words.length - 1; i >= 0; i -= 1) {
    const rest = words.slice(i).join(' ').toLowerCase()
    if (rest.length < 4) continue
    const hits = places.filter((p) => p.name.toLowerCase().startsWith(rest) || p.name.toLowerCase().includes(` ${rest}`))
    if (hits.length === 1) {
      const ref = placeRef(hits[0].name, system)
      if (ref) return { name: hits[0].name, ref }
    }
  }
  return { name: place, ref: null }
}

// one offer per place (the cheapest shop there), cheapest first
export function cartOffers(shops: Shop[]): CartOffer[] {
  const out = new Map<string, CartOffer>()
  for (const s of shops) {
    if (!s.system || !(s.price > 0)) continue
    const { name, ref } = resolve(s.place, s.system)
    const pos = posOf(name, s.system)
    const at = `${pos.system}/${pos.place}`
    const prev = out.get(at)
    if (prev && prev.price <= s.price) continue
    out.set(at, {
      at,
      name: ref?.name ?? s.place,
      system: pos.system,
      pos,
      href: ref?.href ?? null,
      price: s.price,
      ...(s.shop ? { shop: s.shop } : {}),
    })
  }
  return [...out.values()].sort((a, b) => a.price - b.price)
}

export const offerAt = (offers: CartOffer[], place: string, system: string | null) => {
  if (!system) return null
  const pos = posOf(resolve(place, system).name, system)
  return offers.find((o) => o.at === `${pos.system}/${pos.place}`) ?? null
}
