import { msg } from '@/i18n/runtime'
import type { HarvestGround } from './types'

// the game files name their plants in short ("Plant GoldenMedmon"); these are the names players see
const NAMES: Record<string, string> = {
  GoldenMedmon: 'Golden Medmon',
  HeartoftheWoods: 'Heart of the Woods',
  SunsetBerry: 'Sunset Berries',
  Degnous: 'Degnous Root',
  Revenant: 'Revenant Pod',
  Decari: 'Decari Pod',
  Fotia: 'Fotia Seedpod',
  Wuotan: 'Wuotan Seed',
  Pingala: 'Pingala Seeds',
  Amiant: 'Amiant Pod',
  Flareweed: 'Flareweed Stalk',
}

export const isPlant = (preset: string) => !/^Scrap\s/.test(preset)

export function harvestName(preset: string): string {
  const short = preset.replace(/^(Plant|Scrap)\s+/, '')
  return NAMES[short] ?? short.replace(/([a-z])([A-Z])/g, '$1 $2')
}

export const GROUND_LABEL: Record<HarvestGround, string> = {
  forest: msg('Dans les forêts'),
  wood: msg('Sur les arbres et le bois mort, en climat froid'),
  metal: msg('Dans les sols riches en métaux'),
  water: msg('Au bord de l’eau'),
  cold: msg('Dans les zones froides'),
}
