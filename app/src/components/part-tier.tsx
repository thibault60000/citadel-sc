import { t } from '@/i18n/runtime'
import { GRADE_HINT, PART_CLASS } from '@/lib/ships/part-class'
import { Icon } from './icon'

// size, class and grade side by side and coloured, « S2 · Militaire · Grade A » readable at a glance
export function PartTier({ size, cls, grade, big = false }: { size?: number | null; cls: string | null; grade: string | null; big?: boolean }) {
  const c = cls ? PART_CLASS[cls] : undefined
  if (size == null && !c && !grade) return null
  return (
    <span className={`part-tier${big ? ' part-tier--big' : ''}`}>
      {size != null ? <span className="part-tier-size">S{size}</span> : null}
      {c ? (
        <span className="part-tier-cls" style={{ '--tag': c.color }} title={t(c.hint)}>
          <Icon name={c.icon} size={big ? 16 : 12} />
          {t(big ? c.label : c.short)}
        </span>
      ) : null}
      {grade ? (
        <span className={`part-tier-grade part-tier-grade--${grade}`} title={t(GRADE_HINT[grade])}>
          <i>{t('Grade')}</i> {grade}
        </span>
      ) : null}
    </span>
  )
}

// component page hero: class and grade as two big tiles with their meaning
export function PartTierHero({ cls, grade }: { cls: string | null; grade: string | null }) {
  const c = cls ? PART_CLASS[cls] : undefined
  if (!c && !grade) return null
  return (
    <div className="part-hero">
      {c ? (
        <div className="part-hero-tile" style={{ '--tag': c.color }}>
          <span className="part-hero-icon">
            <Icon name={c.icon} size={22} />
          </span>
          <span>
            <small>{t('Classe')}</small>
            <b>{t(c.label)}</b>
            <em>{t(c.hint)}</em>
          </span>
        </div>
      ) : null}
      {grade ? (
        <div className={`part-hero-tile part-hero-tile--grade part-tier-grade--${grade}`}>
          <span className="part-hero-letter">{grade}</span>
          <span>
            <small>{t('Grade')}</small>
            <b>{t('Grade {grade}', { grade })}</b>
            <em>{t(GRADE_HINT[grade] ?? 'De A (meilleur) à D')}</em>
          </span>
        </div>
      ) : null}
    </div>
  )
}
