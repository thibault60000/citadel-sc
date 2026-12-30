import type { StatIcon } from '@/components/stat-glyph'
import type { ItemMenuData } from '@/lib/item-menu'
import type { SlotMount } from '@/lib/ships/ports'

export interface FitCard {
  id: string
  name: string
  href: string | null
  size: number | null
  count: number
  grade: string | null
  // translated, e.g. « Militaire »
  cls: string | null
  image: string | null
  mounts: SlotMount[]
  // key figures as glyph, text, title
  stats: [icon: StatIcon, text: string, title: string][]
  dps?: number
  upgrade: { id: string; count: number } | null
  // slot in the build (lib/ships/builder.ts), null when the game locks it or nothing else fits
  slot: number | null
  // the card stands for a whole slot of alike parts and can split mount by mount (« Dissocier »)
  split?: boolean
  // power grid units it stands for (lib/ships/power.ts); no units, no switch
  units: { key: string; n: number }[]
  // blueprint, comparator card and cart line for the name's menu
  menu?: ItemMenuData | null
}

export interface FitGroup {
  kind: string
  title: string
  icon: StatIcon
  cards: FitCard[]
  // e.g. « 3 canons », translated
  total: string
  more?: { href: string; label: string }
}
