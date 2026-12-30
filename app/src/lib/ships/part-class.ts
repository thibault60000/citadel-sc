// shared by the server and the browser
import type { IconName } from '../../components/icon'
import { t } from '../../i18n/runtime'

export const PART_CLASS: Record<string, { label: string; short: string; color: string; icon: IconName; hint: string }> = {
  military: { label: 'Militaire', short: 'Mili', color: '#ef7a6f', icon: 'i-target', hint: 'Robuste, fait pour le combat' },
  civilian: { label: 'Civil', short: 'Civil', color: '#55b4e0', icon: 'i-orbit', hint: 'Polyvalent, le plus courant' },
  industrial: { label: 'Industriel', short: 'Indus', color: '#ee8d45', icon: 'i-pick', hint: 'Endurant, chauffe peu' },
  stealth: { label: 'Furtif', short: 'Furtif', color: '#a890e8', icon: 'i-eye-off', hint: 'Signature réduite' },
  competition: { label: 'Compétition', short: 'Course', color: '#74c27a', icon: 'i-arrow-up', hint: 'Performances au maximum' },
}

export const GRADE_HINT: Record<string, string> = {
  A: 'Le meilleur grade',
  B: 'Haut de gamme',
  C: 'Milieu de gamme',
  D: 'Entrée de gamme',
}

// "S2 · Mili · Grade A"
export function partTierLine(size: number | null, cls: string | null, grade: string | null): string {
  return [size != null ? `S${size}` : null, cls ? t(PART_CLASS[cls]?.short ?? cls) : null, grade ? t('Grade {grade}', { grade }) : null]
    .filter(Boolean)
    .join(' · ')
}
