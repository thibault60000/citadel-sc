import Link from '@/components/link'
import { Linked } from '@/components/linked'
import type { Expo, ExpoDeal, ExpoRange, ExpoSlot } from '@/lib/events/expo'
import { shipHref } from '@/lib/links'
import { dateRange, dayMonth, dollars } from '@/lib/ui'
import { intlLocale, t } from '@/i18n/runtime'
import { day, slotState } from './expo-days'

function slotLabel(s: ExpoSlot): string {
  if (s.kind === 'show') return 'Best in Show'
  if (s.kind === 'finale') return t('Finale')
  return s.makers.map((mk) => mk.name).join(', ')
}

const shortDay = (iso: string) => `${dayMonth(day(iso)).day} ${dayMonth(day(iso)).month}`

function Price({ x }: { x: ExpoDeal }) {
  return (
    <span className="shop-price">
      {x.was ? <s>{dollars(x.was)}</s> : null}
      <b>{x.upTo ? t('{a} à {b}', { a: dollars(x.price), b: dollars(x.upTo) }) : dollars(x.price)}</b>
    </span>
  )
}

function Deal({ x }: { x: ExpoDeal }) {
  const href = shipHref(x.name)
  const name = t(x.name)
  return (
    <li className="shop-deal">
      <span className="shop-name">{href ? <Link href={href}>{name}</Link> : name}</span>
      <span className="shop-tags">
        {x.warbond ? <span className="shop-tag shop-tag--wb">Warbond</span> : null}
        {x.lti ? <span className="shop-tag">{t('Assurance à vie')}</span> : null}
        {x.since ? <span className="shop-when">{t('dès le {day}', { day: shortDay(x.since) })}</span> : null}
        {x.until ? <span className="shop-when">{t('jusqu’au {day}', { day: shortDay(x.until) })}</span> : null}
      </span>
      <Price x={x} />
    </li>
  )
}

function Range({ r, named }: { r: ExpoRange; named: boolean }) {
  return (
    <div className="shop-range">
      {named ? <p className="shop-range-maker">{r.maker}</p> : null}
      <ul>
        {r.ships.map((x) => {
          const href = shipHref(x.name)
          const body = (
            <>
              {x.name} <span>{x.upTo ? `${dollars(x.price)}–${dollars(x.upTo)}` : dollars(x.price)}</span>
            </>
          )
          return <li key={x.name}>{href ? <Link href={href}>{body}</Link> : body}</li>
        })}
      </ul>
    </div>
  )
}

// the store by day, following the schedule; a maker's name above links to its day
export function ExpoShop({ e, now }: { e: Expo; now: Date }) {
  const days = e.shop.flatMap((b) => {
    const slot = e.slots.find((s) => s.from === b.from)
    return slot ? [{ b, slot }] : []
  })
  const makers = days
    .flatMap(({ b, slot }) => (slot.makers.length ? slot.makers.map((mk) => ({ name: mk.name, from: b.from })) : [{ name: slotLabel(slot), from: b.from }]))
    .sort((a, b) => a.name.localeCompare(b.name, intlLocale()))
  return (
    <>
      <nav className="shop-index" aria-label={t('Aller au jour d’un constructeur')}>
        <span>{t('Par constructeur :')}</span>
        {makers.map((mk) => (
          <a key={mk.name} href={`#shop-${mk.from}`}>
            {mk.name}
          </a>
        ))}
      </nav>
      <ol className="shop-days">
        {days.map(({ b, slot }) => {
          const state = slotState(slot, now)
          const several = (b.ranges?.length ?? 0) > 1
          return (
            <li key={b.from} id={`shop-${b.from}`} className={`shop-day is-${state}`}>
              <div className="shop-when-col">
                <b>{dateRange(day(slot.from), day(slot.to))}</b>
                <span>{slot.days.includes('-') ? t('Jours {days}', { days: slot.days.replace('-', '–') }) : t('Jour {days}', { days: slot.days })}</span>
                <p className="shop-who">{slotLabel(slot)}</p>
                {state === 'now' ? (
                  <span className="chip chip--live">
                    <span className="live-dot" /> {t('En ce moment')}
                  </span>
                ) : null}
              </div>
              <div className="shop-body">
                {b.deals?.length ? (
                  <div className="shop-group">
                    <h3>{t('Offres du jour')}</h3>
                    <ul className="shop-list">
                      {b.deals.map((x, i) => (
                        <Deal key={`${x.name}-${i}`} x={x} />
                      ))}
                    </ul>
                  </div>
                ) : null}
                {b.upgrades?.length ? (
                  <div className="shop-group">
                    <h3>{t('Upgrades Warbond')}</h3>
                    <ul className="shop-list">
                      {b.upgrades.map((x, i) => (
                        <Deal key={`${x.name}-${i}`} x={x} />
                      ))}
                    </ul>
                  </div>
                ) : null}
                {b.ranges?.length ? (
                  <div className="shop-group">
                    <h3>{several ? t('Leurs gammes, avec 10 ans d’assurance') : t('Toute la gamme, avec 10 ans d’assurance')}</h3>
                    {b.ranges.map((r) => (
                      <Range key={r.maker} r={r} named={several} />
                    ))}
                  </div>
                ) : null}
                {b.concepts?.length ? (
                  <div className="shop-group">
                    <h3>{t('Concepts vendus ce jour-là')}</h3>
                    {b.concepts.map((r) => (
                      <Range key={r.maker} r={r} named={b.concepts!.length > 1} />
                    ))}
                  </div>
                ) : null}
                {b.notes?.length ? (
                  <ul className="shop-notes">
                    {b.notes.map((n) => (
                      <li key={n}>
                        <Linked text={t(n)} />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>
    </>
  )
}
