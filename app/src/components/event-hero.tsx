import Link from '@/components/link'
import { Icon } from '@/components/icon'
import { Pic } from '@/components/pic'
import { eventImage, guideFor, type DatedEvent } from '@/lib/data'
import { expoFor } from '@/lib/events/expo'
import { dateRange, untilParts } from '@/lib/ui'
import { t } from '@/i18n/runtime'

// laid out like the home hero (design/HANGAR.md), the picture melting into the page on the right
export function EventHero({ e, now, live }: { e: DatedEvent; now: Date; live: boolean }) {
  const expo = expoFor(e.name)
  const guide = guideFor(e)
  const overdue = live && e.endsAt < now
  const until = overdue ? null : untilParts(live ? e.endsAt : e.startsAt, now)
  return (
    <section className={live ? 'hero hero--section is-live' : 'hero hero--section'} aria-labelledby="ev-spot">
      <div className="hero-bg">
        <Pic src={expo?.image ?? eventImage(e)} alt="" icon="i-event" eager sizes="(min-width: 1250px) 1200px, 100vw" />
      </div>
      <div className="hero-body">
        <p className="eyebrow">{live ? t('En ce moment') : t('Dernier événement')}</p>
        <h2 id="ev-spot">{e.name}</h2>
        <div className="hero-meta">
          <span className="chip">{dateRange(e.startsAt, e.endsAt)}</span>
          {e.tentative ? (
            <span className="chip chip--amber" title={t('Date relayée par les joueurs, pas encore publiée par l’éditeur')}>
              {overdue ? t('Fin annoncée dépassée : vérifie dans le mobiGlas') : t('Fin non confirmée officiellement')}
            </span>
          ) : null}
        </div>
        {until && live ? (
          <div className="countdown" aria-label={t('Temps restant')}>
            <div>
              <b>{until.days}</b>
              <span>{t('jours')}</span>
            </div>
            <div>
              <b>{until.hours}</b>
              <span>{t('heures')}</span>
            </div>
            <div>
              <b>{until.minutes}</b>
              <span>min</span>
            </div>
          </div>
        ) : null}
        <div className="hero-actions">
          {guide ? (
            <Link className="btn" href={`/events/guide/${guide.key}`}>
              <Icon name="i-bookmark" size={16} /> {t('Guide : paliers et récompenses')}
            </Link>
          ) : expo ? (
            <Link className="btn" href={`/events/expo/${expo.key}`}>
              <Icon name="i-event" size={16} /> {t('Voir la page de l’événement')}
            </Link>
          ) : null}
          {e.missionsEvent ? (
            <a className={guide || expo ? 'btn btn--ghost' : 'btn'} href={`#${encodeURIComponent(e.missionsEvent)}`}>
              <Icon name="i-target" size={16} /> {t('Voir les contrats')}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  )
}
