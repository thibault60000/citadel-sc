'use client'

// the campaign's charts: a bar a year, then one year's months beside another's, with the same figures in a table
import { useState } from 'react'
import { useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import { change, monthly, sameMonths, sum, yearMonths, yearsOf, type FundingMetric, type FundingMonth } from '@/lib/funding'
import { num } from '@/lib/ui'
import { Select } from './select'

const money = (v: number, short = false) =>
  new Intl.NumberFormat(intlLocale(), {
    style: 'currency',
    currency: 'USD',
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: short ? 1 : 0,
    ...(short ? { notation: 'compact' as const } : {}),
  }).format(v)
const compact = (v: number) => new Intl.NumberFormat(intlLocale(), { notation: 'compact', maximumFractionDigits: 1 }).format(v)

function Delta({ pct }: { pct: number | null }) {
  if (pct == null) return <span className="muted">—</span>
  const r = Math.round(pct)
  return (
    <span className={r > 0 ? 'fd-up' : r < 0 ? 'fd-down' : undefined}>
      {r > 0 ? '+' : r < 0 ? '−' : ''}
      {num(Math.abs(r))} %
    </span>
  )
}

export function FundingBoard({ months }: { months: FundingMonth[] }) {
  const t = useT()
  const years = yearsOf(months)
  const last = years[years.length - 1]
  const [metric, setMetric] = useState<FundingMetric>('usd')
  const [year, setYear] = useState(last)
  const [versus, setVersus] = useState(last - 1)

  const by = monthly(months, metric)
  const full = (v: number) => (metric === 'usd' ? money(v) : num(v))
  const short = (v: number) => (metric === 'usd' ? money(v, true) : compact(v))
  const totals = years.map((y) => sum(yearMonths(by, y)))
  const top = Math.max(1, ...totals)
  // the last month of the list is still running
  const running = Number(months[months.length - 1][0].slice(5)) - 1
  const now = yearMonths(by, year)
  const then = yearMonths(by, versus)
  const peak = Math.max(1, ...now.map((v) => v ?? 0), ...then.map((v) => v ?? 0))
  const open = year === last || versus === last ? running : null
  const [a, b] = sameMonths(now, then, open)
  const name = (i: number, style: 'long' | 'short') => new Date(Date.UTC(2024, i, 15)).toLocaleDateString(intlLocale(), { month: style, timeZone: 'UTC' })
  const pick = (y: number) => {
    setYear(y)
    setVersus(y > years[0] ? y - 1 : y + 1)
  }
  const options = [...years].reverse().map((y) => ({ value: String(y), label: String(y) }))
  const said = (v: number | null | undefined) => (v == null ? '—' : full(v))

  return (
    <div className="fd">
      <div className="fd-metric" role="group" aria-label={t('Mesure')}>
        <button type="button" aria-pressed={metric === 'usd'} onClick={() => setMetric('usd')}>
          {t('Montants')}
        </button>
        <button type="button" aria-pressed={metric === 'citizens'} onClick={() => setMetric('citizens')}>
          {t('Nouveaux citoyens')}
        </button>
      </div>

      <section className="card fd-card">
        <h2>{t('Année par année')}</h2>
        <p className="muted">{t('Choisis une année pour voir ses mois.')}</p>
        <div className="fd-years">
          {years.map((y, i) => (
            <button key={y} type="button" className="fd-year" aria-pressed={y === year} aria-label={`${y} : ${full(totals[i])}`} onClick={() => pick(y)}>
              <span className="fd-plot">
                <span className="fd-val">{short(totals[i])}</span>
                <span className="fd-bar" style={{ height: `${(Math.max(0, totals[i]) / top) * 86}%` }} />
              </span>
              <span className="fd-lab">{y}</span>
              <span className="fd-tip" aria-hidden="true">
                <b>{full(totals[i])}</b>
                {y === last ? t('{y}, en cours', { y }) : y}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="card fd-card">
        <h2>{t('Mois par mois')}</h2>
        <div className="fd-pick">
          <span className="fd-key is-now" aria-hidden="true" />
          <Select size="sm" aria-label={t('Année')} value={String(year)} options={options} onChange={(v) => setYear(Number(v))} />
          <span className="muted">{t('face à')}</span>
          <span className="fd-key" aria-hidden="true" />
          <Select size="sm" aria-label={t('Année de comparaison')} value={String(versus)} options={options} onChange={(v) => setVersus(Number(v))} />
        </div>
        <div className="fd-months" aria-hidden="true">
          {now.map((v, i) => (
            <div key={i} className="fd-month">
              <span className="fd-plot">
                <span className="fd-bar is-then" style={{ height: `${(Math.max(0, then[i] ?? 0) / peak) * 100}%` }} />
                <span className="fd-bar" style={{ height: `${(Math.max(0, v ?? 0) / peak) * 100}%` }} />
              </span>
              <span className="fd-lab">
                <span className="fd-lab-long">{name(i, 'short')}</span>
                <span className="fd-lab-short">{name(i, 'short').slice(0, 1)}</span>
              </span>
              <span className="fd-tip">
                <b>{said(v)}</b>
                {name(i, 'long')} {year}
                <b>{said(then[i])}</b>
                {name(i, 'long')} {versus}
              </span>
            </div>
          ))}
        </div>
        <div className="fd-scroll">
          <table className="fd-table">
            <thead>
              <tr>
                <th scope="col">{t('Mois')}</th>
                <th scope="col">{year}</th>
                <th scope="col">{versus}</th>
                <th scope="col">{t('Évolution')}</th>
              </tr>
            </thead>
            <tbody>
              {now.map((v, i) => (
                <tr key={i}>
                  <th scope="row">
                    {name(i, 'long')}
                    {i === open ? <small> {t('en cours')}</small> : null}
                  </th>
                  <td>{said(v)}</td>
                  <td>{said(then[i])}</td>
                  <td>
                    <Delta pct={i === open ? null : change(v, then[i])} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{t('Mêmes mois')}</th>
                <td>{full(a)}</td>
                <td>{full(b)}</td>
                <td>
                  <Delta pct={change(a, b)} />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  )
}
