import type { ReactNode } from 'react'
import Link from '@/components/link'
import { RouteToCart } from '@/components/cart-buttons'
import { CommodityThumb, commodityPic } from '@/components/commodity'
import { Icon } from '@/components/icon'
import { L } from '@/components/linked'
import { routeItem } from '@/lib/cart/route-item'
import { placeHref } from '@/lib/links'
import { priceLevelLabel, reachLabel, type PlannedRoute, type zones } from '@/lib/trade/plan'
import type { TradeCommodity } from '@/lib/trade/types'
import { num } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { whereOf, worstSpot } from './route-rows'

type Props = {
  r: PlannedRoute
  c: TradeCommodity | undefined
  best: boolean
  hold: number
  budget: number | undefined
  sort: string | undefined
  zone: ReturnType<typeof zones>[number] | null
  fetched: number | undefined
  chartOf: (r: PlannedRoute, side: 'buy' | 'sell') => ReactNode
}

export function RouteCard({ r, c, best, hold, budget, sort, zone, fetched, chartOf }: Props) {
  const { level, spot } = worstSpot(r, fetched)
  const levelLabel = priceLevelLabel(level)
  // why the hold is not full
  const short =
    r.load < hold ? (budget && r.load === Math.floor(budget / r.from.price) ? t('budget') : r.guess ? t('demande estimée') : t('stock limité')) : null
  // the sort key goes first
  const stats = [
    { key: undefined, label: t('aUEC / min'), value: num(r.perMinute) },
    { key: 'profit', label: t('Bénéfice'), value: `+${num(r.profit)}`, good: true },
    { key: 'time', label: t('Durée'), value: `${r.minutes} min` },
    { key: 'pct', label: t('Marge'), value: `+${Math.round(r.marginPct * 100)} %` },
  ]
  return (
    <article className={`card rt-card${best ? ' rt-card--best' : ''}`}>
      <div className="rt-a">
        {best ? (
          <p className="rt-best-tag">
            {sort === 'profit' ? t('Le plus gros bénéfice') : sort === 'pct' ? t('La meilleure marge') : t('Le meilleur gain à la minute')}
          </p>
        ) : null}
        <Link href={`/trade/${r.slug}`} className="rt-name">
          {c ? <CommodityThumb c={c} size={40} /> : null}
          <h3>{t(r.commodity)}</h3>
        </Link>

        <dl className="rt-stats">
          {stats.map((s) => (
            <div key={s.label} className={`${s.key === sort ? 'is-on' : ''}${s.good ? ' is-good' : ''}`}>
              <dt>{s.label}</dt>
              <dd>{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="rt-b">
        <ol className="rt-path">
          {(['buy', 'sell'] as const).map((side) => {
            const stop = side === 'buy' ? r.from : r.to
            return (
              <li key={side} className={`rt-stop rt-stop--${side}`}>
                <span className="rt-verb">{side === 'buy' ? t('Acheter') : t('Revendre')}</span>
                <span className="rt-place">
                  <b title={whereOf(stop)}>
                    <L href={placeHref(stop.place, stop.system)}>{stop.place}</L>
                  </b>
                  <small>{whereOf(stop)}</small>
                </span>
                <span className="rt-price">
                  {num(stop.price)}
                  <small>/SCU</small>
                  {chartOf(r, side)}
                </span>
              </li>
            )
          })}
        </ol>

        <p className="rt-meta">
          <span title={r.guess ? t('Demande non relevée : charge estimée prudemment') : undefined}>
            {num(r.load)} SCU{short ? ` · ${short}` : ''}
          </span>
          <span>{t('Mise {cost}', { cost: num(r.cost) })}</span>
          {zone ? <span>{t('Départ {where}', { where: reachLabel(r.reach) })}</span> : null}
        </p>

        {/* only when there is a state (design/HANGAR.md rule 3) */}
        {r.illegal || r.auto || levelLabel || r.from.kind === 'outpost' || r.to.kind === 'outpost' ? (
          <div className="rt-labels">
            {r.illegal ? <span className="rt-lab rt-lab--danger">{t('Illégal')}</span> : null}
            {levelLabel ? (
              <span
                className={`rt-lab ${level === 'suspect' ? 'rt-lab--uncertain' : 'rt-lab--warn'}`}
                title={spot.avg ? t('Moyenne récente des relevés : {avg} aUEC/SCU', { avg: num(spot.avg) }) : undefined}
              >
                {levelLabel}
              </span>
            ) : null}
            {r.auto ? (
              <span className="rt-lab">
                <Icon name="i-check" size={12} />
                {t('Chargement auto')}
              </span>
            ) : null}
            {r.from.kind === 'outpost' || r.to.kind === 'outpost' ? <span className="rt-lab">{t('Atterrissage avant-poste')}</span> : null}
          </div>
        ) : null}
      </div>

      <div className="rt-acts">
        <RouteToCart item={routeItem(r, commodityPic(r.slug))} scu={r.load} />
        <Link href={`/trade/${r.slug}`} className="rt-more">
          {t('Tous les prix')} →
        </Link>
      </div>
    </article>
  )
}
