// how the server's blocks are staged, one per subject: each puts its picture or its figure first, then the rest in
// rows. How much of it shows at which width is up to styles/dash-blocks.css
import Link from '@/components/link'
import { OreGem, spotShare } from '@/components/mining'
import { commodityPhoto, eventImage, guideFor, oreImage, type DatedEvent } from '@/lib/data'
import { expoFor } from '@/lib/events/expo'
import { placeHref } from '@/lib/links'
import type { Ore, OreSpot } from '@/lib/mining/types'
import { priceChart } from '@/lib/prices/view'
import { KIND_LABEL as PROMO_KIND, type PromoView } from '@/lib/promos/board'
import type { PlannedRoute } from '@/lib/trade/plan'
import type { TradeSpot } from '@/lib/trade/types'
import { compact as short, dateRange, dayMonth, dollars, METHOD_LABEL, nb, num, plural, RARITY_ORE } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { Pic } from '../pic'
import { Day, Feature, Figs, Row, Rows } from './parts'

// ---------------------------------------------------------------- events --

const eventHref = (e: DatedEvent) => {
  const g = guideFor(e)
  if (g) return `/events/guide/${g.key}`
  const x = expoFor(e.name)
  return x ? `/events/expo/${x.key}` : e.missionsEvent ? `/events#${encodeURIComponent(e.missionsEvent)}` : '/events'
}
// days to the start, or to the end of a running one; none past an unconfirmed end
const eventDays = (e: DatedEvent, now: Date) => {
  const d = Math.ceil(((e.status === 'live' ? e.endsAt : e.startsAt).getTime() - now.getTime()) / 864e5)
  return d > 0 ? d : null
}

export function EventsScene({ list, now, compact }: { list: DatedEvent[]; now: Date; compact: boolean }) {
  if (!list.length) return <p className="muted">{t('Aucun événement annoncé pour l’instant.')}</p>
  if (compact)
    return (
      <Rows>
        {list.slice(0, 4).map((e) => {
          const days = eventDays(e, now)
          return (
            <Row
              key={e.name}
              href={eventHref(e)}
              lead={<Day {...dayMonth(e.startsAt)} />}
              name={t(e.name)}
              sub={e.status === 'live' ? t('En cours') : dateRange(e.startsAt, e.endsAt)}
              fig={days}
              unit={days ? plural(days, 'jour') : null}
              good={e.status === 'live'}
            />
          )
        })}
      </Rows>
    )
  return (
    <div className="dev">
      {list.slice(0, 3).map((e, i) => {
        const days = eventDays(e, now)
        const live = e.status === 'live'
        return (
          <Feature
            key={e.name}
            href={eventHref(e)}
            image={expoFor(e.name)?.image ?? eventImage(e)}
            icon="i-event"
            small={i > 0}
            live={live}
            kicker={i && !live ? null : live ? t('En cours') : t('Prochain événement')}
            title={t(e.name)}
            sub={dateRange(e.startsAt, e.endsAt)}
            fig={days}
            unit={days ? plural(days, 'jour') : null}
          />
        )
      })}
    </div>
  )
}

// ----------------------------------------------------------------- mining --

export function OreScene({
  ore: o,
  spots,
  best,
  limit,
}: {
  ore: Ore
  spots: OreSpot[]
  // the best price once refined
  best: { price: number; place: string } | null
  limit: number
}) {
  const [top, ...rest] = spots.slice(0, limit)
  const image = oreImage(o.slug)
  const max = top?.chance || 1
  return (
    <div className="dore" style={{ '--ore': RARITY_ORE[o.rarity]?.color }}>
      {top ? (
        <div className="dore-top">
          <span className="dore-pic">{image ? <Pic src={image} alt="" icon="i-gem" width={320} /> : <OreGem rarity={o.rarity} size={64} />}</span>
          <div className="dore-best">
            <p>
              <i>{t(RARITY_ORE[o.rarity]?.label)}</i> · {t(METHOD_LABEL[top.method])}
            </p>
            <b>{spotShare(top)}</b>
            <span>
              <Place name={top.location} system={top.system} />
              <small>
                {top.system} · {t('teneur {min}–{max} %', { min: Math.round(top.minPct), max: Math.round(top.maxPct) })}
              </small>
            </span>
          </div>
        </div>
      ) : null}
      {best ? (
        <p className="dore-sale">
          {t('Vente raffiné :')}{' '}
          <b>
            {num(best.price)} <small>aUEC</small>
          </b>{' '}
          {t('à {place}', { place: best.place })}
        </p>
      ) : null}
      {rest.length ? (
        <ol className="dore-list">
          {rest.map((s) => (
            <li key={s.location} style={{ '--r': s.chance / max }}>
              <Place name={s.location} system={s.system} />
              <small>{s.system}</small>
              <b>{spotShare(s)}</b>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  )
}

function Place({ name, system }: { name: string; system: string }) {
  const to = placeHref(name, system)
  return to ? <Link href={to}>{t(name)}</Link> : <span>{t(name)}</span>
}

// ------------------------------------------------------------------ trade --

// the price over the last weeks, as a stepped line filled to its foot (a price holds until it moves)
function Spark({ points, last }: { points: [number, number | null][]; last: number }) {
  const from = Math.max(points[0]?.[0] ?? 0, last - 60)
  const known = points.filter((p): p is [number, number] => p[1] != null)
  const seen = known.filter((p) => p[0] >= from)
  if (seen.length < 3) return null
  const values = seen.map((p) => p[1])
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const x = (d: number) => (((d - seen[0][0]) / Math.max(1, last - seen[0][0])) * 100).toFixed(1)
  const y = (v: number) => (hi === lo ? 14 : 26 - ((v - lo) / (hi - lo)) * 22).toFixed(1)
  const line = seen.map((p, i) => (i ? `H${x(p[0])}V${y(p[1])}` : `M0 ${y(p[1])}`)).join('') + 'H100'
  return (
    <svg className="dpr-spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <path className="is-fill" d={`${line}V30H0Z`} />
      <path className="is-line" d={line} />
    </svg>
  )
}

export function PriceScene({
  slug,
  name,
  buy,
  sell,
  limit,
  compact,
}: {
  slug: string
  name: string
  buy: TradeSpot[]
  sell: TradeSpot[]
  limit: number
  compact: boolean
}) {
  const from = [...buy].sort((a, b) => a.price - b.price).slice(0, limit)
  const to = [...sell].sort((a, b) => b.price - a.price).slice(0, limit)
  if (!from.length && !to.length) return <p className="muted">{t('Aucun terminal ne la traite en ce moment.')}</p>
  const series = priceChart('commodity', slug)?.series ?? []
  const gain = from[0] && to[0] ? to[0].price - from[0].price : null
  const photo = commodityPhoto(slug)
  const side = (id: 'buy' | 'sell', label: string, spots: TradeSpot[]) => {
    if (!spots.length) return null
    const s = series.find((x) => x.id === id)
    const [best, ...rest] = spots
    return (
      <div className={`dpr-side dpr-side--${id}`}>
        <div className="dpr-best">
          <p>{label}</p>
          <b>{num(best.price)}</b>
          <Place name={best.place} system={best.system} />
          <small>{best.system}</small>
          {s && !compact ? <Spark points={s.points} last={s.last} /> : null}
        </div>
        {rest.length ? (
          <ol className="dpr-rest">
            {rest.map((x) => (
              <li key={x.terminal}>
                <Place name={x.place} system={x.system} />
                <b>{num(x.price)}</b>
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    )
  }
  return (
    <div className="dpr">
      {!compact && (photo || (gain && gain > 0)) ? (
        <div className="dpr-head">
          {photo ? (
            <span className="dpr-pic">
              <Pic src={photo} alt={name} icon="i-box" width={160} />
            </span>
          ) : null}
          {gain && gain > 0 ? (
            <p>
              <b>+{num(gain)}</b>
              <small>{t('aUEC de marge par SCU')}</small>
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="dpr-sides">
        {side('buy', t('Acheter'), from)}
        {side('sell', t('Vendre'), to)}
      </div>
    </div>
  )
}

export function RoutesScene({ routes }: { routes: PlannedRoute[] }) {
  if (!routes.length) return <p className="muted">{t('Aucune route rentable pour cette soute en ce moment.')}</p>
  return (
    <ol className="drt">
      {routes.map((r) => (
        <li key={`${r.slug}-${r.from.terminal}-${r.to.terminal}`} style={{ '--r': r.perMinute / routes[0].perMinute }}>
          <span className="drt-what">
            <b>{t(r.commodity)}</b>
            <span className="drt-path">
              <span>{r.from.place}</span>
              <i aria-hidden="true" />
              <span className="sr-only">→</span>
              <span>{r.to.place}</span>
            </span>
          </span>
          <span className="drt-num">
            <b>+{short(r.profit)}</b>
            <small>
              {short(Math.round(r.perMinute))}/min · {Math.round(r.minutes)} min
            </small>
          </span>
        </li>
      ))}
    </ol>
  )
}

// ------------------------------------------------------------------ store --

interface DealView {
  slug: string
  name: string
  image: string | null
  std: number
  wb: number
  off: number
}
export function DealsScene({ list, compact }: { list: DealView[]; compact: boolean }) {
  if (!list.length) return <p className="muted dash-empty-line">{t('Aucun upgrade Warbond en vente en ce moment.')}</p>
  const usd = (cents: number) => dollars(cents / 100)
  const prices = (d: DealView) => (
    <>
      <s>{usd(d.std)}</s> {usd(d.wb)}
    </>
  )
  const [top, ...rest] = list
  const rows = (some: DealView[]) => (
    <Rows cols>
      {some.map((d) => (
        <Row key={d.slug} href="/ccu-chains" image={d.image} icon="i-ship" name={d.name} sub={prices(d)} fig={`−${usd(d.off)}`} good />
      ))}
    </Rows>
  )
  if (compact) return rows(list)
  return (
    <div className="dst">
      <Feature href="/ccu-chains" image={top.image} icon="i-ship" kicker="Warbond" title={top.name} sub={prices(top)} fig={`−${usd(top.off)}`} />
      {rest.length ? rows(rest) : null}
    </div>
  )
}

const promoSub = (p: PromoView) => [t(PROMO_KIND[p.kind]), p.warbond ? 'Warbond' : null, nb(p.days, 'jour')].filter(Boolean).join(' · ')
const promoName = (p: PromoView) => (p.kind === 'upgrade' ? t('Upgrade vers {name}', { name: p.name }) : p.name)

export function PromosScene({ list, total, warbond, compact }: { list: PromoView[]; total: number; warbond: number; compact: boolean }) {
  const [top, ...rest] = list
  const price = (p: PromoView) => (
    <>
      {p.base ? <s>{dollars(p.base)}</s> : null} {dollars(p.price)}
    </>
  )
  const rows = (some: PromoView[]) => (
    <Rows cols>
      {some.map((p) => (
        <Row
          key={p.id}
          href={p.store || null}
          image={p.image}
          icon="i-coins"
          name={promoName(p)}
          sub={promoSub(p)}
          fig={p.percent ? `−${p.percent} %` : dollars(p.price)}
          unit={p.percent ? price(p) : null}
        />
      ))}
    </Rows>
  )
  if (compact) return rows(list)
  return (
    <div className="dst">
      <Feature
        href={top.store || null}
        image={top.image}
        icon="i-coins"
        kicker={promoSub(top)}
        title={promoName(top)}
        sub={price(top)}
        fig={top.percent ? `−${top.percent} %` : null}
      />
      <div className="dst-side">
        <Figs
          items={[
            { value: num(total), label: t('en cours') },
            { value: num(warbond), label: t('dont Warbond') },
          ]}
        />
        {rest.length ? rows(rest) : null}
      </div>
    </div>
  )
}
