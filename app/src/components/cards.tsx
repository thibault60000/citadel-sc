import Link from '@/components/link'
import { intlLocale, t } from '@/i18n/runtime'
import { STAT_ICON } from './stat-glyph'
import { refFor } from '@/lib/compare/build'
import { CompareCard } from './compare-buttons'
import { FleetAdd } from './fleet-add'
import {
  CATEGORY_LABEL,
  contractImage,
  eventImage,
  guideFor,
  item,
  itemName,
  obtainFor,
  rewardItem,
  rewardShip,
  shipImage,
  wikeloFrench,
  prose,
  type DatedEvent,
  type Ship,
} from '@/lib/data'
import type { Mission } from '@/lib/missions/types'
import { expoFor } from '@/lib/events/expo'
import {
  careerGlow,
  compact,
  dateRange,
  dayMonth,
  difficultyLabel,
  factionInline,
  inDays,
  initials,
  minutes,
  missionIcon,
  nb,
  num,
  pay,
  PLAYSTYLE,
  qty,
  TAGS,
  missionReward,
  wikeloRank,
} from '@/lib/ui'
import type { Contract } from '@/lib/wikelo/types'
import { Icon, type IconName } from './icon'
import { OreGem } from './mining'
import { CareerTag, SizeTag } from './tags'
import { Pic } from './pic'
import '@/styles/cards.css'
import { isConcept } from '@/lib/ships/concepts'
import { shipUrlSlug } from '@/lib/ships/url'
import { gameName } from '@/lib/game-name'

export function WikeloCard({ c }: { c: Contract }) {
  const reward = rewardItem(c)
  const ship = rewardShip(c)
  const frText = wikeloFrench(c)
  return (
    // same picture as its ship card (career light, 16/10 frame)
    <Link href={`/wikelo/${c.id}`} className={`card card--amber${ship ? ' ship-card' : ''}`} style={ship ? { '--glow': careerGlow(ship.career) } : undefined}>
      <div className="card-media">
        <Pic src={contractImage(c)} alt={gameName(reward?.name ?? c.name, reward?.nameFr)} tone="amber" icon="i-ship" width={320} />
        <span className="badge-corner chip chip--amber">{t(CATEGORY_LABEL[c.category])}</span>
        {c.reputationMin ? <span className="badge-corner-r chip chip--violet">{wikeloRank(c.reputationMin)}</span> : null}
      </div>
      <div className="card-body">
        <h3 className="card-title">{ship?.name ?? gameName(reward?.name ?? c.rewards[0]?.name ?? c.name, reward?.nameFr)}</h3>
        <p className="card-sub" title={c.name}>
          {t('Contrat « {title} »', { title: t(frText?.title ?? c.name) })}
        </p>
        {ship ? (
          <div className="stat-row">
            {ship.dps.pilot ? (
              <span>
                <b>{compact(ship.dps.pilot)}</b> DPS
              </span>
            ) : null}
            {ship.shield?.hp ? (
              <span>
                <b>{compact(ship.shield.hp)}</b> {t('bouclier')}
              </span>
            ) : null}
            {ship.speed?.scm ? (
              <span>
                <b>{num(ship.speed.scm)}</b> m/s
              </span>
            ) : null}
          </div>
        ) : null}
        <Ingredients c={c} max={8} />
        <div className="card-foot">
          <span>{t('{items} à rapporter', { items: nb(c.orders.length, 'objet') })}</span>
          <Icon name="i-chevron" size={14} />
        </div>
      </div>
    </Link>
  )
}

export function Ingredients({ c, max = 99 }: { c: Contract; max?: number }) {
  const shown = c.orders.slice(0, max)
  return (
    <div className="avatars">
      {shown.map((o) => {
        const it = item(o.id)
        return (
          <span key={o.id} className="avatar" title={`${qty(o.quantity, o.unit)} ${t(itemName(o.id, o.name))}`}>
            {it?.image ? (
              <Pic src={it.image} alt="" width={40} />
            ) : obtainFor(o.name).ore ? (
              <OreGem rarity={obtainFor(o.name).ore!.rarity} size={30} />
            ) : (
              initials(o.name)
            )}
            {it?.image ? null : <i className="pic-glow" aria-hidden="true" />}
            <span className="qty">{o.unit === 'SCU' ? `${o.quantity}S` : o.quantity}</span>
          </span>
        )
      })}
      {c.orders.length > max ? <span className="avatar">+{c.orders.length - max}</span> : null}
    </div>
  )
}

export function MissionTags({ m, max = 99 }: { m: Mission; max?: number }) {
  // how it plays first, then what it is about
  const ordered = [...PLAYSTYLE.filter((x) => m.tags.includes(x)), ...m.tags.filter((x) => !PLAYSTYLE.includes(x))]
  return (
    <div className="chips">
      {ordered.slice(0, max).map((tag) => (
        <span key={tag} className={`chip ${TAGS[tag].tone}`}>
          {t(TAGS[tag].label)}
        </span>
      ))}
    </div>
  )
}

// asleep: the contract's event is not running now
export function MissionCard({ m, asleep = false }: { m: Mission; asleep?: boolean }) {
  const diff = difficultyLabel(m.difficulty)
  const time = minutes(m.minutes)
  return (
    <Link href={`/contracts/${m.id}`} className="card mission">
      <div className="mission-top">
        <span className="type-icon" title={t(m.typeLabel) ?? undefined}>
          <Icon name={missionIcon(m.type) as IconName} size={18} />
        </span>
        {m.rewardMin != null ? (
          <span className="reward">
            {missionReward(m)}
            <small>aUEC</small>
          </span>
        ) : (
          <span className="reward reward--none">{pay(m)}</span>
        )}
      </div>
      <div>
        <h3 title={m.titleEn}>{t(m.title)}</h3>
        <p className="card-sub">{[t(m.contractor), t(m.typeLabel)].filter(Boolean).join(' · ')}</p>
      </div>
      <MissionTags m={m} max={5} />
      <ul className="facts-inline">
        {m.enemies ? (
          <li>
            <Icon name="i-target" size={13} />
            {m.enemies.min === m.enemies.max ? m.enemies.max : `${m.enemies.min}–${m.enemies.max}`} {factionInline(m.enemies.faction)}
          </li>
        ) : null}
        {diff ? (
          <li>
            <Icon name="i-alert" size={13} />
            {diff}
          </li>
        ) : null}
        {time ? (
          <li>
            <Icon name="i-clock" size={13} />
            {time}
          </li>
        ) : null}
        {m.reputation ? (
          <li>
            <Icon name="i-arrow-up" size={13} />+{t('{n} rép.', { n: num(m.reputation) })}
          </li>
        ) : null}
        {m.items.length || m.blueprints.length ? (
          <li className="good">
            <Icon name="i-box" size={13} />
            {m.blueprints.length ? nb(m.blueprints.length, 'plan') : t('objets')}
          </li>
        ) : null}
      </ul>
      <div className="card-foot">
        <span className="chips">
          {m.event ? <span className={`chip ${asleep ? '' : 'chip--green'}`}>{asleep ? `${t(m.event)} · ${t('hors saison')}` : t(m.event)}</span> : null}
          {m.retired ? <span className="chip">{t('Retiré')}</span> : null}
          {m.board ? <span className="chip chip--violet">{m.board === 'guild' ? 'Guild Contracts' : 'Personal Contracts'}</span> : null}
          {m.illegal ? <span className="chip chip--red">{t('Illégal')}</span> : null}
          {m.systems.slice(0, 3).map((s) => (
            <span key={s} className="chip">
              {s}
            </span>
          ))}
        </span>
        <Icon name="i-chevron" size={14} />
      </div>
    </Link>
  )
}

// all-day calendar entry (RFC 5545: the end date is the day after)
const icsDay = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, '')
function calendarFile(e: DatedEvent) {
  const end = new Date(e.endsAt.getTime() + 864e5)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//La Citadelle//FR',
    'BEGIN:VEVENT',
    `UID:${icsDay(e.startsAt)}-${encodeURIComponent(e.name)}@citadelsc.com`,
    `DTSTAMP:${icsDay(new Date())}T000000Z`,
    `DTSTART;VALUE=DATE:${icsDay(e.startsAt)}`,
    `DTEND;VALUE=DATE:${icsDay(end)}`,
    `SUMMARY:${e.name.replace(/[,;\n]/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join('\r\n'))}`
}

export function EventCard({ e, now }: { e: DatedEvent; now: Date }) {
  const d = dayMonth(e.startsAt)
  const g = guideFor(e)
  const x = g ? undefined : expoFor(e.name)
  const href = g ? `/events/guide/${g.key}` : x ? `/events/expo/${x.key}` : e.missionsEvent ? `/events#${encodeURIComponent(e.missionsEvent)}` : null
  // no guide or contracts yet, so the tile opens in place with what is known and a calendar entry
  if (!href) {
    const text = prose(`event:${e.name}`)
    return (
      <details className="card event-card event-card--open">
        <summary>
          <EventCardBody e={e} now={now} d={d} guide={null} />
          <span className="event-more" aria-hidden="true">
            <Icon name="i-chevron" size={14} />
          </span>
        </summary>
        <div className="event-detail">
          {text ? (
            <p>{t(text)}</p>
          ) : (
            <p className="muted">{t('Pas encore de détail sur cet événement : les récompenses et les contrats apparaissent ici dès qu’ils sont connus.')}</p>
          )}
          <ul className="facts-inline">
            <li>
              <Icon name="i-event" size={13} />
              {dateRange(e.startsAt, e.endsAt)}
              {e.tentative ? ` · ${t('fin à confirmer')}` : ''}
            </li>
            <li>
              <Icon name="i-clock" size={13} />
              {inDays(e.startsAt, now)}
            </li>
          </ul>
          <a className="btn btn--ghost event-ics" href={calendarFile(e)} download={`${e.name.replace(/[^\w-]+/g, '-')}.ics`}>
            <Icon name="i-download" size={14} /> {t('Ajouter à mon calendrier')}
          </a>
        </div>
      </details>
    )
  }
  return (
    <Link href={href} className="card event-card">
      <EventCardBody e={e} now={now} d={d} guide={g ? 'guide' : x ? 'expo' : null} />
    </Link>
  )
}

function EventCardBody({ e, now, d, guide }: { e: DatedEvent; now: Date; d: { day: string | number; month: string }; guide: 'guide' | 'expo' | null }) {
  return (
    <>
      <div
        className="card-media"
        style={{ background: `linear-gradient(135deg, ${e.colors[0]}55, ${e.colors[1]}33)`, '--glow': e.colors[0], '--glow2': e.colors[1] }}
      >
        <Pic src={eventImage(e)} alt={t(e.name)} icon="i-event" width={320} />
        {e.status === 'live' ? (
          <span className="badge-corner chip chip--live">
            <span className="live-dot" /> {t('En cours')}
          </span>
        ) : e.status === 'ended' ? (
          <span className="badge-corner chip chip--ended">{t('Terminé')}</span>
        ) : (
          <span className="badge-corner chip">{inDays(e.startsAt, now)}</span>
        )}
      </div>
      <div className="card-body">
        <div className="event-date">
          <span className="day">
            <b>{d.day}</b>
            <small>{d.month}</small>
          </span>
          <div>
            <h3 className="card-title">{t(e.name)}</h3>
            <p className="card-sub">
              {dateRange(e.startsAt, e.endsAt)}
              {e.tentative ? ` · ${t('fin à confirmer')}` : ''}
            </p>
          </div>
        </div>
        {guide ? (
          <div className="card-foot">
            <span style={{ color: 'var(--cyan-ink)' }}>
              {guide === 'expo' ? t('Programme : constructeurs jour par jour, vaisseaux, Free Fly') : t('Guide : paliers, récompenses, meilleurs contrats')}
            </span>
            <Icon name="i-chevron" size={14} />
          </div>
        ) : null}
      </div>
    </>
  )
}

export { STAT_ICON, StatGlyph, type StatIcon } from './stat-glyph'

export function StatLegend() {
  const items: [string, string][] = [
    [STAT_ICON.dps, 'DPS'],
    [STAT_ICON.shield, t('Bouclier')],
    [STAT_ICON.speed, t('Vitesse')],
    [STAT_ICON.cargo, t('Cargo (SCU)')],
  ]
  return (
    <span className="stat-legend">
      {items.map(([d, label]) => (
        <span key={label}>
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={d} />
          </svg>
          {label}
        </span>
      ))}
    </span>
  )
}

function statShort(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n) || n === 0) return '—'
  const a = Math.abs(n)
  if (a >= 1e6) return `${(n / 1e6).toLocaleString(intlLocale(), { maximumFractionDigits: a >= 1e7 ? 0 : 1 })}M`
  if (a >= 1e4) return `${(n / 1e3).toLocaleString(intlLocale(), { maximumFractionDigits: a >= 1e5 ? 0 : 1 })}k`
  return Math.round(n).toLocaleString(intlLocale()).replace(/\s/g, '\u202f')
}

// `priority`: an early card whose picture is the largest thing on screen, fetched at once
export function ShipCard({ s, priority = false }: { s: Ship; priority?: boolean }) {
  const cheapest = s.buy[0]
  return (
    <CompareCard cref={refFor('ship', s.slug)} shell={s.kind === 'ship'}>
      <Link href={`/ships/${shipUrlSlug(s.slug)}`} className="card ship-card" style={{ '--glow': careerGlow(s.career) }}>
        <div className="card-media">
          <Pic src={shipImage(s)} alt={s.name} icon="i-ship" width={320} eager={priority} />
          {s.wikelo ? <span className="badge-corner chip chip--amber">Wikelo</span> : null}
          {isConcept(s) ? <span className="badge-corner chip chip--amber">{t('Concept')}</span> : null}
          <SizeTag size={s.size} className="badge-corner-r" />
        </div>
        <div className="card-body">
          <div>
            <p className="eyebrow">{s.manufacturer}</p>
            <h3 className="card-title">{s.name.replace(new RegExp(`^${s.manufacturer?.split(' ')[0] ?? ''}\\s+`), '')}</h3>
          </div>
          <p className="card-sub card-sub--tags">
            <CareerTag c={s.career} />
            {s.role ? <span>{t(s.role)}</span> : null}
          </p>
          <div className="ship-stats">
            {[
              { label: t('Dégâts par seconde (pilote)'), icon: STAT_ICON.dps, value: statShort(s.dps.pilot) },
              { label: t('Bouclier'), icon: STAT_ICON.shield, value: statShort(s.shield?.hp) },
              { label: t('Vitesse de croisière (m/s)'), icon: STAT_ICON.speed, value: statShort(s.speed?.scm) },
              { label: t('Cargo (SCU)'), icon: STAT_ICON.cargo, value: statShort(s.cargo) },
            ]
              // a concept has none of the game's figures: only what is announced
              .filter((x) => !s.concept || x.value !== '—')
              .map((x) => (
                <div key={x.label} title={x.label}>
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d={x.icon} />
                  </svg>
                  <span className="sr-only">{x.label}</span>
                  <b>{x.value}</b>
                </div>
              ))}
          </div>
          <div className="card-foot">
            <span>
              {/* a ship in the game but not yet in its files keeps its store price */}
              {s.concept && s.msrp
                ? t('Prix réel : {price} $', { price: compact(s.msrp) })
                : isConcept(s)
                  ? t('Pas encore jouable')
                  : cheapest
                    ? t('En jeu dès {price} aUEC', { price: compact(cheapest.price) })
                    : t('Non vendu en jeu')}
            </span>
            <Icon name="i-chevron" size={14} />
          </div>
        </div>
      </Link>
      {s.kind === 'ship' ? (
        // over the picture, under the size tag, since the compare button owns the card's foot
        <span className="card-cmp" style={{ top: 44, bottom: 'auto' }}>
          <FleetAdd slug={s.slug} icon />
        </span>
      ) : null}
    </CompareCard>
  )
}
