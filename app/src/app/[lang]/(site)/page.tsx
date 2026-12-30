import Link, { MoreLink } from '@/components/link'
import { EventCard, MissionCard, ShipCard, WikeloCard } from '@/components/cards'
import { Icon } from '@/components/icon'
import { Pic } from '@/components/pic'
import { prose, contractImage, datedEvents, dropsWindow, eventImage, eventMissions, guideFor, ships, wikelo } from '@/lib/data'
import { dateRange, dayMonth, nb, untilParts } from '@/lib/ui'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { expoFor } from '@/lib/events/expo'
import { WidePage } from '@/components/wide-switch'
import { HomeApps } from '@/components/home-apps'
import { CompanionBand } from '@/components/companion-band'
import { DashPromo } from '@/components/dashboard/promo'
import { Section } from '@/components/section'

export const revalidate = 10800

export default async function Home() {
  await initLang()
  const now = new Date()
  const events = datedEvents(now)
  const live = events.find((e) => e.status === 'live')
  const featured = live ?? events[0]
  const upcoming = events.filter((e) => e !== featured).slice(0, 6)
  const liveMissions = featured?.missionsEvent ? eventMissions(featured.missionsEvent) : []
  // past an unconfirmed end there is nothing left to count down to
  const overdue = !!live && featured.endsAt < now
  const until = featured && !overdue ? untilParts(live ? featured.endsAt : featured.startsAt, now) : null
  const featuredGuide = featured ? guideFor(featured) : undefined
  // an expo has its own page, with no contracts to list nor session to plan
  const featuredExpo = featured && !featuredGuide ? expoFor(featured.name) : undefined
  const drops = featuredGuide?.twitch ? dropsWindow(featuredGuide.twitch, now) : null

  const wk = wikelo()
    .contracts.filter((c) => c.category === 'vaisseaux' && contractImage(c))
    .slice(0, 6)
  // ships buyable in game, strongest first
  const fleet = ships()
    .filter((s) => s.images.length && s.buy.length && s.kind === 'ship')
    .sort((a, b) => (b.dps.pilot ?? 0) - (a.dps.pilot ?? 0))
    // two rows of six on a wide screen, eight shown elsewhere
    .slice(0, 12)

  return (
    <>
      <WidePage />
      {/* always first, above the event */}
      <CompanionBand />
      {/* the personal board, for a first visit to find it */}
      <DashPromo />
      {/* above the event, so a first visit sees it without opening the launcher */}
      <HomeApps />
      {/* side by side on a wide screen, contracts under both (src/styles/wide-pages.css) */}
      <div className="home-top">
        {featured ? (
          <section className={live ? 'hero is-live' : 'hero'}>
            <div className="hero-bg">
              {/* an expo's key art (a cockpit, a hall) over the calendar poster, which is mostly schedule text */}
              <Pic src={expoFor(featured.name)?.image ?? eventImage(featured)} alt="" icon="i-event" eager sizes="(min-width: 1250px) 1200px, 100vw" />
            </div>
            <div className="hero-body">
              <p className="eyebrow">{live ? t('Événement en cours') : t('Prochain événement')}</p>
              <h1>{featured.name}</h1>
              {prose(`event:${featured.name}`) ? null : null}
              <div className="hero-meta">
                {live ? (
                  <span className="chip chip--green">
                    <span className="live-dot" /> {t('En cours')}
                  </span>
                ) : null}
                <span className="chip">{dateRange(featured.startsAt, featured.endsAt)}</span>
                {featured.tentative ? (
                  <span className="chip chip--amber" title={t('Date relayée par les joueurs, pas encore publiée par l’éditeur')}>
                    {overdue ? t('Fin annoncée dépassée : vérifie dans le mobiGlas') : t('Fin non confirmée officiellement')}
                  </span>
                ) : null}
                {liveMissions.length ? <span className="chip">{nb(liveMissions.length, 'contrat dédié', 'contrats dédiés')}</span> : null}
                {featuredGuide && drops?.live ? (
                  <Link className="chip chip--violet" href={`/events/guide/${featuredGuide.key}#twitch`}>
                    {t('Twitch Drops jusqu’au {day} {month}', dayMonth(drops.endsAt))}
                  </Link>
                ) : null}
              </div>
              {until ? (
                <div className="countdown" aria-label={live ? t('Temps restant') : t('Commence dans')}>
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
                {featuredGuide ? (
                  <Link className="btn" href={`/events/guide/${featuredGuide.key}`}>
                    <Icon name="i-bookmark" size={16} /> {t('Guide : paliers et récompenses')}
                  </Link>
                ) : null}
                {featuredExpo ? (
                  <Link className="btn" href={`/events/expo/${featuredExpo.key}`}>
                    <Icon name="i-event" size={16} /> {t('Voir la page de l’événement')}
                  </Link>
                ) : (
                  <>
                    <Link
                      className={featuredGuide ? 'btn btn--ghost' : 'btn'}
                      href={featured.missionsEvent ? `/events#${encodeURIComponent(featured.missionsEvent)}` : '/events'}
                    >
                      <Icon name="i-target" size={16} /> {t('Voir les contrats')}
                    </Link>
                    <Link className="btn btn--ghost" href="/play?g=event">
                      <Icon name="i-compass" size={16} /> {t('Planifier ma session')}
                    </Link>
                  </>
                )}
                <Link className="btn btn--ghost" href="/events">
                  {t('Calendrier')}
                </Link>
              </div>
            </div>
          </section>
        ) : null}

        {liveMissions.length ? (
          <Section
            className="home-live"
            eyebrow={featured!.name}
            title={t("Les contrats de l'événement")}
            aside={<MoreLink href={`/events#${encodeURIComponent(featured!.missionsEvent!)}`}>{t('Tout voir')}</MoreLink>}
          >
            <div className="grid grid--wide">
              {liveMissions
                .slice()
                .sort((a, b) => (b.rewardMax ?? 0) - (a.rewardMax ?? 0))
                .slice(0, 6)
                .map((m) => (
                  <MissionCard key={m.id} m={m} />
                ))}
            </div>
          </Section>
        ) : null}

        {upcoming.length ? (
          <Section className="home-next" eyebrow={t('Calendrier')} title={t('À venir')} aside={<MoreLink href="/events">{t('Tous les événements')}</MoreLink>}>
            <div className="timeline">
              {/* a fourth one fills the column on a wide screen */}
              {upcoming.slice(0, 4).map((e) => (
                <EventCard key={e.name} e={e} now={now} />
              ))}
            </div>
          </Section>
        ) : null}
      </div>

      {wk.length ? (
        <Section eyebrow="Wikelo Emporium" amber title={t('Les vaisseaux de Wikelo')} aside={<MoreLink href="/wikelo">{t('Tous les échanges')}</MoreLink>}>
          <div className="grid">
            {wk.map((c) => (
              <WikeloCard key={c.id} c={c} />
            ))}
          </div>
        </Section>
      ) : null}

      {fleet.length ? (
        <Section eyebrow={t('Hangar')} title={t('Les plus armés, achetables en jeu')} aside={<MoreLink href="/ships">{t('Toute la flotte')}</MoreLink>}>
          <div className="grid home-fleet">
            {fleet.map((s) => (
              <ShipCard key={s.slug} s={s} />
            ))}
          </div>
        </Section>
      ) : null}
    </>
  )
}
