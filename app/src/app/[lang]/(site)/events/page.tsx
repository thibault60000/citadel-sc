import { EventCard, MissionCard } from '@/components/cards'
import { EventHero } from '@/components/event-hero'
import { FoldButton } from '@/components/fold-button'
import { PastEventCard } from '@/components/past-event'
import { datedEvents, eventMissions, eventNames, lastEvent, pastEvents } from '@/lib/data'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'
import { nb } from '@/lib/ui'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import { PageHead } from '@/components/page-head'

export const revalidate = 10800
export const generateMetadata = staticMeta(() => ({
  title: t('Événements Star Citizen : calendrier et contrats'),
  description: t(
    'Les événements Star Citizen en cours et à venir : dates, guides complets, récompenses et contrats disponibles uniquement pendant l’événement.',
  ),
  path: '/events',
}))

export default async function EventsPage() {
  await initLang()
  const now = new Date()
  const events = datedEvents(now)
  const live = events.filter((e) => e.status === 'live')
  const next = events.filter((e) => e.status !== 'live')
  // with nothing running, the last event stays in the spotlight until the next starts
  const last = live.length ? null : lastEvent(now)
  const spotlight = live.length ? live : last ? [last] : []
  const liveNames = new Set(live.map((e) => e.missionsEvent).filter(Boolean))
  // events with contracts in the game files, the running one first
  const past = pastEvents()
  const groups = eventNames().sort((a, b) => Number(liveNames.has(b)) - Number(liveNames.has(a)))

  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Temporaire')} title={t('Événements')} />

      {spotlight[0] ? <EventHero e={spotlight[0]} now={now} live={live.length > 0} /> : null}
      {spotlight.length > 1 ? (
        <section className="section">
          <div className="timeline">
            {spotlight.slice(1).map((e) => (
              <EventCard key={e.name} e={e} now={now} />
            ))}
          </div>
        </section>
      ) : null}

      {/* fold state kept in this browser (lib/fold.ts) */}
      <section className="section" id="upcoming" data-fold="upcoming">
        <div className="section-head">
          <h2 className="fold-title">
            {t('Prochainement')}
            <FoldButton id="upcoming" label={t('les prochains événements')} />
          </h2>
        </div>
        <div className="timeline fold-body" id="fold-upcoming">
          {next.map((e) => (
            <EventCard key={e.name} e={e} now={now} />
          ))}
        </div>
      </section>

      {past.length ? (
        <section className="section" id="past" data-fold="past">
          <div className="section-head">
            <div>
              <h2 className="fold-title">
                {t('Événements passés')}
                <FoldButton id="past" label={t('les événements passés')} />
              </h2>
            </div>
          </div>
          <div className="grid grid--wide fold-body" id="fold-past">
            {past.map((e) => (
              <PastEventCard key={e.key} e={e} />
            ))}
          </div>
        </section>
      ) : null}

      {groups.map((name) => {
        const list = eventMissions(name).sort((a, b) => (b.rewardMax ?? 0) - (a.rewardMax ?? 0))
        return (
          <Section
            key={name}
            id={name}
            eyebrow={liveNames.has(name) ? t('En cours') : t('Contrats d’événement')}
            title={name}
            intro={
              liveNames.has(name)
                ? t('{contracts} disponibles pendant l’événement.', { contracts: nb(list.length, 'contrat') })
                : t('{contracts} qui reviennent quand l’événement est actif.', { contracts: nb(list.length, 'contrat') })
            }
          >
            <div className="grid grid--wide">
              {list.map((m) => (
                <MissionCard key={m.id} m={m} />
              ))}
            </div>
          </Section>
        )
      })}
    </>
  )
}
