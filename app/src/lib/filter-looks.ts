// chip looks, so every listing reads like the ships one
import type { ChipLook } from '@/components/filters'
import type { MissionTag } from './missions/types'
import { RARITY_GEAR, TAGS } from './ui'

const TONE: Record<string, string> = {
  'chip--red': '#ef7a6f',
  'chip--violet': '#a890e8',
  'chip--amber': '#ee8d45',
  'chip--cyan': '#55b4e0',
  'chip--green': '#74c27a',
  '': '#8c8577',
}
const GREY = '#8c8577'

export const tagLook = (t: MissionTag): ChipLook => ({ icon: TAGS[t].icon as ChipLook['icon'], color: TONE[TAGS[t].tone] ?? GREY })

// contract types, matched on the french label
const TYPES: [RegExp, ChipLook][] = [
  [/mining/i, { icon: 'i-pick', color: '#ee8d45' }],
  [/prime/i, { icon: 'i-target', color: '#ee8d45' }],
  [/mercenaire|jcj/i, { icon: 'i-target', color: '#ef7a6f' }],
  [/prioritaire/i, { icon: 'i-alert', color: '#ef7a6f' }],
  [/enqu[eê]te/i, { icon: 'i-search', color: '#a890e8' }],
  [/événement|evenement/i, { icon: 'i-event', color: '#a890e8' }],
  [/battaglia/i, { icon: 'i-shield', color: '#a890e8' }],
  [/recyclage/i, { icon: 'i-recycle', color: '#ee8d45' }],
  [/collecte/i, { icon: 'i-gem', color: '#74c27a' }],
  [/fret|transport/i, { icon: 'i-box', color: '#74c27a' }],
  [/livraison|coursier/i, { icon: 'i-route', color: '#55b4e0' }],
  [/ravitaillement/i, { icon: 'i-fuel', color: '#55b4e0' }],
  [/maintenance/i, { icon: 'i-wrench', color: '#55b4e0' }],
]
export const missionTypeLook = (label: string): ChipLook => TYPES.find(([re]) => re.test(label))?.[1] ?? { icon: 'i-bookmark', color: GREY }

// star map colours
const SYSTEMS: Record<string, string> = { Stanton: '#ee8d45', Pyro: '#ef7a6f', Nyx: '#a890e8' }
export const systemLook = (s: string): ChipLook => ({ icon: 'i-orbit', color: SYSTEMS[s] ?? GREY })

// contracts; difficulty goes from easy (green) to deadly (red)
export const PAY_LOOK: Record<string, ChipLook> = {
  low: { icon: 'i-coins', color: '#8c8577' },
  mid: { icon: 'i-coins', color: '#55b4e0' },
  high: { icon: 'i-coins', color: '#ee8d45' },
}
export const LEGAL_LOOK: Record<string, ChipLook> = {
  legal: { icon: 'i-shield', color: '#74c27a' },
  illegal: { icon: 'i-alert', color: '#ef7a6f' },
}
export const CREW_LOOK: Record<string, ChipLook> = {
  solo: { icon: 'i-helmet', color: '#55b4e0' },
  group: { icon: 'i-ship', color: '#a890e8' },
}
const DIFF = ['#74c27a', '#a3e635', '#ee8d45', '#ee8d45', '#ef7a6f', '#e11d48']
export const difficultyLook = (n: number): ChipLook => ({ bars: n, color: DIFF[n - 1] ?? GREY })

// fps gear
export const rarityLook = (r: string): ChipLook => ({ icon: 'i-gem', color: RARITY_GEAR[r]?.color ?? GREY })
export const PIECE_LOOK: Record<string, ChipLook> = {
  helmet: { icon: 'i-helmet', color: '#55b4e0' },
  core: { icon: 'i-shield', color: '#55b4e0' },
  arms: { icon: 'i-hex', color: '#55b4e0' },
  legs: { icon: 'i-hex', color: '#55b4e0' },
  backpack: { icon: 'i-box', color: '#55b4e0' },
  undersuit: { icon: 'i-helmet', color: '#a890e8' },
}
export const WEIGHT_LOOK: Record<string, ChipLook> = {
  light: { bars: 2, color: '#74c27a' },
  medium: { bars: 4, color: '#ee8d45' },
  heavy: { bars: 6, color: '#ef7a6f' },
}
const WEAPONS: [RegExp, ChipLook][] = [
  [/m[ée]dical|medpen|soin/i, { icon: 'i-shield', color: '#74c27a' }],
  [/crossbow|arbal/i, { icon: 'i-target', color: '#a890e8' }],
  [/rail|électromagn/i, { icon: 'i-target', color: '#a890e8' }],
  [/extingu|tractor|tracteur|utilit|multi.?tool/i, { icon: 'i-wrench', color: '#55b4e0' }],
  [/toy|jouet/i, { icon: 'i-target', color: '#e879f9' }],
  [/sniper|précision/i, { icon: 'i-target', color: '#a890e8' }],
  [/pistol/i, { icon: 'i-target', color: '#55b4e0' }],
  [/shotgun|pompe/i, { icon: 'i-target', color: '#ee8d45' }],
  [/lmg|hmg|mitrailleuse/i, { icon: 'i-target', color: '#ef7a6f' }],
  [/smg|mitraillette/i, { icon: 'i-target', color: '#74c27a' }],
  [/launcher|lance|rocket|missile/i, { icon: 'i-alert', color: '#ef7a6f' }],
  [/rifle|fusil/i, { icon: 'i-target', color: '#ee8d45' }],
  [/melee|mêlée|knife|couteau/i, { icon: 'i-wrench', color: '#8c8577' }],
  [/grenade|gadget|tool|outil/i, { icon: 'i-chip', color: '#55b4e0' }],
]
export const weaponLook = (t: string): ChipLook => WEAPONS.find(([re]) => re.test(t))?.[1] ?? { icon: 'i-target', color: GREY }
export const SOURCE_LOOK: Record<string, ChipLook> = {
  shop: { icon: 'i-cart', color: '#55b4e0' },
  loot: { icon: 'i-pin', color: '#ee8d45' },
  lootable: { icon: 'i-box', color: '#ee8d45' },
  plan: { icon: 'i-bookmark', color: '#74c27a' },
  craft: { icon: 'i-wrench', color: '#74c27a' },
  wikelo: { icon: 'i-coins', color: '#ee8d45' },
  event: { icon: 'i-event', color: '#a890e8' },
}
// one bar per size
export const sizeLook = (n: number): ChipLook => ({ bars: Math.max(1, Math.min(6, n)), color: '#55b4e0' })

// mining
export const METHOD_LOOK: Record<string, ChipLook> = {
  ship: { icon: 'i-ship', color: '#55b4e0' },
  ground: { icon: 'i-pick', color: '#ee8d45' },
  fps: { icon: 'i-helmet', color: '#74c27a' },
}
