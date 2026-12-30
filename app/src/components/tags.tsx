import { career, careerStyle, SIZES } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { Icon, type IconName } from './icon'

// badges that tell similar things apart at a glance, by role (colour + pictogram) and size (a gauge)
export function CareerTag({ c, label }: { c: string | null; label?: string }) {
  if (!c) return null
  const st = careerStyle(c)
  // careers stay neutral (design/HANGAR.md); the pictogram tells them apart, colour belongs to the sections
  return (
    <span className="tag tag--career">
      <Icon name={st.icon as IconName} size={12} />
      {label ?? career(c)}
    </span>
  )
}

export function SizeBars({ n }: { n: number }) {
  return (
    <i className="size-bars" aria-hidden="true">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <b key={i} className={i <= n ? 'on' : undefined} />
      ))}
    </i>
  )
}

export function SizeTag({ size, className }: { size: number | null; className?: string }) {
  if (!size) return null
  return (
    <span className={`tag tag--size${className ? ` ${className}` : ''}`} title={t('Taille {size} : {name}', { size, name: t(SIZES[size] ?? '') })}>
      <SizeBars n={size} />
      {SIZES[size] ? t(SIZES[size]) : t('Taille {size}', { size })}
    </span>
  )
}
