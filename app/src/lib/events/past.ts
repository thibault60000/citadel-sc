// tiers of data-snapshot/past-events.json
import type { PastEvent, PastTier, PastUnit } from './types'
import { t } from '@/i18n/runtime'
import { nb, num } from '../ui'

// "10 800 points", "777 SCU", "60 %"
export function amount(unit: PastUnit, n: number): string {
  if (unit === 'percent') return `${n} %`
  if (unit === 'scu') return `${num(n)} SCU`
  if (unit === 'missions') return nb(n, 'mission')
  return nb(n, 'point')
}

// its label, else its threshold, else its rank
export const tierName = (e: PastEvent, tier: PastTier, i: number) =>
  t(tier.label) ?? (tier.at != null ? amount(e.unit, tier.at) : t('Palier {n}', { n: i + 1 }))

export const rewardCount = (e: PastEvent) => e.tracks.reduce((n, tr) => n + tr.tiers.reduce((m, x) => m + x.rewards.length, 0), 0)
export const tierCount = (e: PastEvent) => e.tracks.reduce((n, tr) => n + tr.tiers.length, 0)

// chips of the page
export const UNIT_LABEL: Record<PastUnit, string> = {
  points: 'Paliers en points',
  scu: 'Paliers en SCU livrés',
  missions: 'Paliers en missions',
  percent: 'Paliers de progression',
  phase: 'Paliers par phase',
  chapter: 'Paliers par chapitre',
}
