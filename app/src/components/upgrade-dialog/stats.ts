import type { IconName } from '@/components/icon'
import type { PartStats } from '@/lib/play/types'
import type { PartView, SlotType } from '@/lib/ships/upgrades'
import { num } from '@/lib/ui'
import { intlLocale } from '@/i18n/runtime'

export const TYPE_LABEL: Record<SlotType, string> = {
  mining: 'Tête de minage',
  beam: 'Rayon tracteur',
  module: 'Module de salvage',
  shield: 'Bouclier',
  power: 'Générateur',
  cooler: 'Refroidisseur',
  quantum: 'Moteur quantique',
  radar: 'Radar',
  gun: 'Canon',
  missile: 'Missile',
}
export const TYPE_ICON: Record<SlotType, IconName> = {
  mining: 'i-pick',
  beam: 'i-recycle',
  module: 'i-recycle',
  shield: 'i-shield',
  power: 'i-chip',
  cooler: 'i-chip',
  quantum: 'i-compass',
  radar: 'i-orbit',
  gun: 'i-target',
  missile: 'i-target',
}

// the first stat of each type ranks the parts; `low` means smaller is better
// `signed` is a percent modifier that can be negative (mining head on rock), shown signed, without a bar, compared in points
export type StatDef = { key: keyof PartStats; label: string; unit?: string; low?: boolean; digits?: number; signed?: boolean }
export const STATS: Record<SlotType, StatDef[]> = {
  beam: [
    { key: 'sForce', label: 'Poussée max', unit: 'kN' },
    { key: 'sRange', label: 'Portée', unit: 'm' },
    { key: 'sAngle', label: 'Angle max', unit: '°' },
    { key: 'sTether', label: 'Rupture du lien', unit: 's', digits: 2 },
  ],
  module: [
    { key: 'sSpeed', label: 'Vitesse de découpe', unit: '%' },
    { key: 'sRadius', label: 'Rayon du faisceau', unit: '%' },
    { key: 'sEff', label: 'Matière récupérée', unit: '%' },
  ],
  mining: [
    { key: 'mPower', label: 'Puissance max' },
    { key: 'mExtract', label: 'Extraction' },
    { key: 'mRange', label: 'Portée idéale', unit: 'm' },
    { key: 'mModules', label: 'Modules' },
    { key: 'mResist', label: 'Résistance', unit: '%', low: true, signed: true },
    { key: 'mInstab', label: 'Instabilité', unit: '%', low: true, signed: true },
    { key: 'mWindow', label: 'Zone verte', unit: '%', signed: true },
  ],
  shield: [
    { key: 'hp', label: 'Points de bouclier' },
    { key: 'regen', label: 'Régénération', unit: '/s' },
  ],
  power: [{ key: 'segments', label: 'Segments d’énergie' }],
  cooler: [{ key: 'coolant', label: 'Refroidissement' }],
  quantum: [
    { key: 'qSpeed', label: 'Vitesse quantique', unit: 'Mm/s', digits: 1 },
    { key: 'qSpool', label: 'Mise en route', unit: 's', low: true, digits: 1 },
    { key: 'qFuel', label: 'Consommation', low: true, digits: 4 },
  ],
  radar: [
    { key: 'aimMax', label: 'Assistance de visée', unit: 'm' },
    { key: 'aimMin', label: 'Assistance dès', unit: 'm', low: true },
  ],
  gun: [
    { key: 'dps', label: 'Dégâts / seconde' },
    { key: 'alpha', label: 'Dégâts par tir', digits: 1 },
    { key: 'range', label: 'Portée', unit: 'm' },
  ],
  missile: [
    { key: 'oDmg', label: 'Dégâts' },
    { key: 'oLock', label: 'Verrouillage', unit: 's', low: true, digits: 1 },
    { key: 'oLockRange', label: 'Portée de verrouillage', unit: 'm' },
    { key: 'oSpeed', label: 'Vitesse', unit: 'm/s' },
  ],
}
// stats every ship part has (mining heads have none)
export const COMMON: StatDef[] = [
  { key: 'em', label: 'Signature EM', low: true },
  { key: 'health', label: 'Résistance' },
]

export function fmt(v: number | undefined, d?: StatDef) {
  if (v == null) return '—'
  if (d?.signed) return `${v > 0 ? '+' : v < 0 ? '−' : ''}${num(Math.abs(Math.round(v)))}`
  return d?.digits ? v.toLocaleString(intlLocale(), { maximumFractionDigits: d.digits }) : num(Math.round(v))
}

// better or worse than the reference, shown with a glyph as well as a colour (never colour alone)
type Tone = 'up' | 'down' | 'same' | null
export function toneOf(v: number | undefined, base: number | undefined, d: Pick<StatDef, 'low' | 'signed'>): Tone {
  if (v == null || base == null) return null
  const diff = d.signed ? Math.round(v) - Math.round(base) : v - base
  // under half a thousandth counts as equal
  if (diff === 0 || (!d.signed && base !== 0 && Math.abs(diff / base) < 0.0005)) return 'same'
  return (d.low ? diff < 0 : diff > 0) ? 'up' : 'down'
}

// stats won and lost against the mounted part
export function tally(p: PartView, ref: PartView | null, defs: StatDef[]) {
  let up = 0
  let down = 0
  if (ref && p !== ref)
    for (const d of defs) {
      const tone = toneOf(p.stats[d.key] as number | undefined, ref.stats[d.key] as number | undefined, d)
      if (tone === 'up') up++
      else if (tone === 'down') down++
    }
  return { up, down }
}

// mining heads and salvage beams and modules have none of the ship part stats
export const isTool = (type: SlotType) => type === 'mining' || type === 'beam' || type === 'module'

// the list's order: the main stat, the best balance against the mounted part, the price, or one stat column
export type Sort = 'stat' | 'gain' | 'price' | keyof PartStats
