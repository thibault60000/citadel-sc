// what the server hands the mining calculator (app/mining/calculator/page.tsx)
import type { MiningGadget, MiningLaser, MiningModule, MiningVehicle } from '@/lib/mining/gear-types'

export interface CalcOre {
  slug: string
  name: string
  // the ore's base resistance (%) and instability, before the player types the scanner's
  resistance: number
  instability: number
  image: string | null
  // best aUEC per refined SCU, and where
  sell: { price: number; place: string } | null
  // refineries with a better yield for it (%)
  refineries: { name: string; system: string; bonus: number }[]
}

export interface CalcData {
  lasers: MiningLaser[]
  modules: MiningModule[]
  gadgets: MiningGadget[]
  vehicles: MiningVehicle[]
  ores: CalcOre[]
  refineries: string[]
  // refinery name to its star map page, when there is one
  refineryHrefs?: Record<string, string>
}

export type CalcTab = 'break' | 'refining' | 'my-refining' | 'split'
