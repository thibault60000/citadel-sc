'use client'

import { useT } from '@/i18n/client'
import { msg } from '@/i18n/runtime'
import { weaponType } from '@/lib/ui'

// a ship's kind, a gear type (weapon type, armour weight) or a place type, translated
const SHIP_KIND: Record<string, string> = { ship: msg('Vaisseau'), ground: msg('Terrestre'), gravlev: msg('Gravlev') }
const ARMOR: Record<string, string> = { light: msg('Armure légère'), medium: msg('Armure moyenne'), heavy: msg('Armure lourde') }
const PLACE_KIND: Record<string, string> = { city: msg('Ville'), station: msg('Station'), outpost: msg('Avant-poste') }

export function useCategory() {
  const t = useT()
  return (cat: string) => {
    if (cat.startsWith('armor:')) return t(ARMOR[cat.slice(6)] ?? ARMOR.medium)
    if (SHIP_KIND[cat]) return t(SHIP_KIND[cat])
    if (PLACE_KIND[cat]) return t(PLACE_KIND[cat])
    return weaponType(cat) ?? cat
  }
}
