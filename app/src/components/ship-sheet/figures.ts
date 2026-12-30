import type { Ship } from '@/lib/data'
import type { Standing } from '@/lib/ships/compare'
import type { CrossCheckField } from '@/lib/ships/crosscheck'
import { num } from '@/lib/ui'
import { t } from '@/i18n/runtime'

export const CROSS_LABEL: Record<CrossCheckField, string> = {
  scmSpeed: 'vitesse SCM',
  maxSpeed: 'vitesse max',
  length: 'longueur',
  beam: 'largeur',
  height: 'hauteur',
  mass: 'masse à vide',
  cargo: 'soute',
  crew: 'équipage',
}

// rank among its kind for one stat
export type Rank = (get: (x: Ship) => number | null | undefined, low?: boolean) => Standing | null

// note for stats contradicted by an independent reading of the game files (never naming the source); `format`
// matches the stat's display so both sides never round to the same number
export function crossNoteFor(s: Ship) {
  const cc = s.crossCheck
  return (field: CrossCheckField, format: (x: number) => string = (x) => num(x)) => {
    const f = cc?.fields[field]
    if (f?.status !== 'diverge' || f.shown == null) return undefined
    const refs = [f.fleetyards, f.rsi].filter((x): x is number => x != null)
    const others = [...new Set(refs.map(format))]
    const vars = { others: others.join(` ${t('et')} `), shown: format(f.shown), gap: Math.round((f.gapPct ?? 0) * 100) }
    return refs.length > 1
      ? t('À vérifier : deux relevés indépendants donnent {others}, contre {shown} ici (écart de {gap} %)', vars)
      : t('À vérifier : un relevé indépendant donne {others}, contre {shown} ici (écart de {gap} %)', vars)
  }
}
