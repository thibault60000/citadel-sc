import type { Delivery } from '@/lib/cargo-plan/store'
import type { CrateSize } from '@/lib/ships/cargo'
import type { HoldGrid } from '@/lib/ships/types'

export interface PlanShip {
  slug: string
  name: string
  maker: string | null
  image: string | null
  scu: number
  hold: HoldGrid[]
  sizes: CrateSize[]
}

// one colour per delivery, by its place in the list: spread round the wheel so neighbours differ
const hue = (i: number) => (200 + i * 53) % 360
export const swatch = (i: number) => `hsl(${hue(i)} 72% 58%)`
export const FACE = (i: number) => ({
  top: `hsl(${hue(i)} 72% 64%)`,
  left: `hsl(${hue(i)} 66% 48%)`,
  right: `hsl(${hue(i)} 60% 36%)`,
  edge: `hsl(${hue(i)} 50% 20%)`,
})

export const label = (d: Delivery, i: number, t: (s: string, v?: Record<string, string | number>) => string) => d.name || t('Livraison {n}', { n: i + 1 })
