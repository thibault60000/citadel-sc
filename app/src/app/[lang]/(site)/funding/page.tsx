import { FundingBoard } from '@/components/funding-board'
import { PageHead } from '@/components/page-head'
import { initLang } from '@/i18n/server'
import { intlLocale, t } from '@/i18n/runtime'
import { funding } from '@/lib/data'
import { staticMeta } from '@/lib/static-meta'
import { num } from '@/lib/ui'
import '@/styles/page-funding.css'

export const revalidate = 10800

export const generateMetadata = staticMeta(() => ({
  title: t('Financement de SC : montants et citoyens, mois par mois depuis 2012'),
  description: t('Le total récolté par SC, les nouveaux citoyens, chaque année et chaque mois depuis octobre 2012, et deux années côte à côte.'),
  path: '/funding',
}))

export default async function FundingPage() {
  await initLang()
  const f = funding()
  const usd = (v: number) =>
    new Intl.NumberFormat(intlLocale(), { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(v)
  const month = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString(intlLocale(), { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const best = [...f.months].sort((a, b) => b[1] - a[1]).slice(0, 5)
  const year = f.months[f.months.length - 1]?.[0].slice(0, 4)
  const thisYear = f.months.filter(([m]) => m.startsWith(`${year}-`)).reduce((n, m) => n + m[1], 0)

  return (
    <>
      <PageHead eyebrow={t('Depuis octobre 2012')} title={t('Financement')} />
      {f.months.length ? (
        <>
          <dl className="fd-stats">
            <div className="card">
              <dt>{t('Total récolté')}</dt>
              <dd>{usd(f.total)}</dd>
            </div>
            <div className="card">
              <dt>{t('Citoyens')}</dt>
              <dd>{num(f.citizens)}</dd>
            </div>
            <div className="card">
              <dt>{t('Depuis janvier {year}', { year })}</dt>
              <dd>{usd(thisYear)}</dd>
            </div>
          </dl>
          <FundingBoard months={f.months} />
          <section className="card fd-card">
            <h2>{t('Les plus gros mois')}</h2>
            <ol className="fd-best">
              {best.map(([m, v]) => (
                <li key={m}>
                  <span>{month(m)}</span>
                  <b>{usd(v)}</b>
                </li>
              ))}
            </ol>
          </section>
        </>
      ) : (
        <p className="muted">{t('Les chiffres arrivent bientôt.')}</p>
      )}
      <p className="muted fd-foot">
        {t('Montants en dollars, d’après le compteur officiel ; les mois anciens viennent de relevés quotidiens de la communauté, à moins de 1 % près.')}{' '}
        {f.updatedAt
          ? t('Dernier relevé : {date}.', {
              date: new Date(f.updatedAt).toLocaleDateString(intlLocale(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
            })
          : null}{' '}
        <a href="https://robertsspaceindustries.com/funding-goals" target="_blank" rel="noreferrer">
          {t('Compteur officiel')} →
        </a>
      </p>
    </>
  )
}
