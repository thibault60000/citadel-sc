import type { ReactNode } from 'react'
import Link from '@/components/link'
import { Icon } from '@/components/icon'
import { num } from '@/lib/ui'
import { localePath } from '@/i18n/config'
import { currentLang, t } from '@/i18n/runtime'

const BUDGETS = [
  { uec: undefined, label: 'Sans limite' },
  { uec: 50_000, label: '50 k' },
  { uec: 200_000, label: '200 k' },
  { uec: 1_000_000, label: '1 M' },
]

export function BudgetField({
  budget,
  link,
  hidden,
}: {
  budget: number | undefined
  link: (p: Record<string, string | undefined>) => string
  hidden: (omit: string) => ReactNode
}) {
  return (
    <details className="rs-field" name="route-setup">
      <summary>
        <span className="rs-ico">
          <Icon name="i-coins" size={18} />
        </span>
        <span className="rs-text">
          <span className="rs-label">{t('Mise')}</span>
          <b>{budget ? `${num(budget)} aUEC` : t('Sans limite')}</b>
          <small>{budget ? t('par trajet') : t('la soute se remplit')}</small>
        </span>
        <Icon name="i-chevron" size={12} className="rs-caret" />
      </summary>
      <div className="rs-pop">
        <div className="chips">
          {BUDGETS.map((b) => (
            <Link key={b.label} href={link({ budget: b.uec ? String(b.uec) : undefined })} className={`chip${b.uec === budget ? ' chip--cyan' : ''}`}>
              {t(b.label)}
            </Link>
          ))}
        </div>
        <form action={localePath(currentLang(), '/routes')} className="budget-form">
          {hidden('budget')}
          <input
            type="number"
            name="budget"
            min={1000}
            step={1000}
            defaultValue={budget && !BUDGETS.some((b) => b.uec === budget) ? budget : undefined}
            placeholder={t('Montant libre')}
            aria-label={t('Montant à investir en aUEC')}
          />
          <span className="muted">aUEC</span>
          <button className="btn btn--ghost" type="submit">
            OK
          </button>
        </form>
      </div>
    </details>
  )
}
