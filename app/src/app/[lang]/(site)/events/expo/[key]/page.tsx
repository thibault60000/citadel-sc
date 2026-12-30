import type { Metadata } from 'next'
import Link, { MoreLink } from '@/components/link'
import { notFound } from 'next/navigation'
import { Icon } from '@/components/icon'
import { KeyStat } from '@/components/infographic'
import { Breadcrumbs, FaqLd } from '@/components/json-ld'
import { Linked } from '@/components/linked'
import { Pic } from '@/components/pic'
import { TrackView } from '@/components/track-view'
import { guideWindow } from '@/lib/data'
import { CERTAINTY_LABEL, expo, expos, type Certainty } from '@/lib/events/expo'
import { dateRange, dayMonth, untilParts } from '@/lib/ui'
import { pageMeta } from '@/lib/seo'
import { initLang } from '@/i18n/server'
import { intlLocale, t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import { PageHead } from '@/components/page-head'
import { day, slotState } from './expo-days'
import { ExpoShop } from './expo-shop'
import '@/styles/past-event.css'
import '@/styles/expo.css'

export const revalidate = 10800
export const dynamicParams = false
export function generateStaticParams() {
  return expos().map((e) => ({ key: e.key }))
}

type Props = { params: Promise<{ key: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const e = expo((await params).key)
  if (!e) return { title: t('Événements') }
  return pageMeta({
    title: t('{name} : programme, vaisseaux et Free Fly — Star Citizen', { name: e.name }),
    description: t(e.intro),
    path: `/events/expo/${e.key}`,
    image: e.image,
  })
}

const TONE: Record<Certainty, string> = { official: 'chip--green', leak: 'chip--violet', rumor: 'chip--amber', removed: 'chip--red' }

function Sure({ s }: { s: Certainty }) {
  return <span className={`chip ${TONE[s]} expo-sure`}>{t(CERTAINTY_LABEL[s])}</span>
}

function utc(iso: string) {
  const d = new Date(iso)
  return `${dayMonth(d).day} ${dayMonth(d).month}, ${d.toLocaleTimeString(intlLocale(), { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })} UTC`
}

export default async function ExpoPage({ params }: Props) {
  await initLang()
  const e = expo((await params).key)
  if (!e) notFound()
  const now = new Date()
  const { startsAt, endsAt, live } = guideWindow(e, now)
  const start = startsAt!
  const end = endsAt!
  const over = end < now
  const left = live ? untilParts(end, now) : !over ? untilParts(start, now) : null
  const makers = e.slots.reduce((n, s) => n + s.makers.length, 0)
  const showDays = Math.round((end.getTime() - start.getTime()) / 864e5)

  return (
    <>
      <WidePage />
      <Breadcrumbs
        trail={[
          [t('Événements'), '/events'],
          [e.name, `/events/expo/${e.key}`],
        ]}
      />
      <TrackView event="event_guide_viewed" props={{ event_key: e.key, event_name: e.name, live, days_left: live && left ? left.days : null }} />
      <FaqLd items={e.faq.map((f) => ({ q: t(f.q), a: t(f.a) }))} />
      <Link className="back" href="/events">
        ← {t('Événements')}
      </Link>

      <PageHead className="ig-head" eyebrow={t('Salon annuel des vaisseaux')} title={e.name}>
        <div className="chips ig-head-chips">
          {live ? (
            <span className="chip chip--green">
              <span className="live-dot" /> {t('En cours')}
            </span>
          ) : over ? (
            <span className="chip chip--ended">{t('Terminé')}</span>
          ) : null}
          <span className="chip">{dateRange(start, end)}</span>
          <span className="chip">
            <Icon name="i-pin" size={13} /> {e.place}
          </span>
          {left && !over ? (
            <span className="chip chip--amber">
              {live
                ? t('Encore {days} j {hours} h', { days: left.days, hours: left.hours })
                : t('Ouverture dans {days} j {hours} h', { days: left.days, hours: left.hours })}
            </span>
          ) : null}
          <a className="chip chip--violet" href="#free-fly">
            {t('Jeu gratuit pendant tout le salon')}
          </a>
        </div>
        <div className="ig-stats">
          <KeyStat value={String(showDays)} label={t('jours de salon')} icon="i-event" tone="tone-cyan" href="#schedule" />
          <KeyStat value="200+" label={t('vaisseaux à essayer gratuitement')} icon="i-ship" tone="tone-amber" href="#free-fly" />
          <KeyStat value={String(makers)} label={t('constructeurs à l’honneur')} icon="i-star" tone="tone-violet" href="#schedule" />
          <KeyStat value={e.patch.version} label={t('le patch du salon')} icon="i-wrench" tone="tone-green" href="#patch" />
        </div>
        <div className="past-hero">
          <Pic src={e.image} alt={e.name} icon="i-event" eager sizes="(max-width: 1280px) 100vw, 1240px" />
        </div>
      </PageHead>

      <Section
        id="schedule"
        eyebrow={t('Programme officiel')}
        title={t('Un constructeur à l’honneur tous les deux jours')}
        intro={t(
          'Tous les vaisseaux sont exposés dès l’ouverture. La location gratuite d’un vaisseau, elle, s’ouvre les jours de son constructeur, puis pour tous pendant la finale.',
        )}
      >
        <ol className="expo-days">
          {e.slots.map((s) => {
            const state = slotState(s, now)
            return (
              <li key={`${s.from}-${s.kind}`} className={`expo-day expo-day--${s.kind} is-${state}`}>
                <div className="expo-day-head">
                  <b>{dateRange(day(s.from), day(s.to))}</b>
                  <span>{s.days.includes('-') ? t('Jours {days}', { days: s.days.replace('-', '–') }) : t('Jour {days}', { days: s.days })}</span>
                  {state === 'now' ? (
                    <span className="chip chip--live">
                      <span className="live-dot" /> {t('En ce moment')}
                    </span>
                  ) : state === 'past' ? (
                    <span className="chip chip--ended">{t('Passé')}</span>
                  ) : null}
                </div>
                {s.makers.length ? (
                  <ul className={`expo-posters expo-posters--${Math.min(s.makers.length, 4)}`}>
                    {s.makers.map((mk) => (
                      <li key={mk.name}>
                        {mk.poster ? (
                          <img src={mk.poster} alt={t('Affiche IAE 2956 de {maker}', { maker: mk.name })} loading="lazy" width={360} height={720} />
                        ) : (
                          <span className="expo-poster-none" aria-hidden="true">
                            <Icon name="i-ship" size={28} />
                          </span>
                        )}
                        <span className="expo-maker">{mk.name}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="expo-day-title">{s.kind === 'show' ? 'Best in Show' : t('Finale')}</p>
                )}
                {s.makers.some((mk) => mk.lineup.length) ? (
                  <details className="expo-lineup">
                    <summary>{t('{n} vaisseaux et véhicules à essayer', { n: s.makers.reduce((n, mk) => n + mk.lineup.length, 0) })}</summary>
                    {s.makers.map((mk) => (
                      <div key={mk.name}>
                        {s.makers.length > 1 ? <p className="expo-lineup-maker">{mk.name}</p> : null}
                        <ul>
                          {mk.lineup.map((n) => (
                            <li key={n}>{n}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </details>
                ) : null}
                <p className="expo-day-note">
                  <Linked text={t(s.note)} />
                </p>
              </li>
            )
          })}
        </ol>
        <details className="ig-more">
          <summary>{t('Le calendrier officiel en image')}</summary>
          <div className="expo-figure">
            <Pic src={e.schedule} alt={t('Calendrier des constructeurs de l’IAE 2956')} icon="i-event" sizes="(max-width: 1280px) 100vw, 1240px" />
          </div>
        </details>
      </Section>

      <Section
        id="free-fly"
        eyebrow={t('Free Fly')}
        title={t('Jouer gratuitement pendant l’IAE')}
        intro={t('Du {start} au {end} : pas besoin d’acheter le jeu.', { start: utc(e.freeFly.start), end: utc(e.freeFly.end) })}
      >
        <ul className="ig-tips">
          {e.hall.map((f) => (
            <li key={f.text}>
              <Icon name="i-check" size={16} />
              <span>
                <Sure s={f.status} /> <Linked text={t(f.text)} />
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="ships"
        eyebrow={t('Nouveautés')}
        title={t('Les vaisseaux attendus')}
        intro={t('Ce qui est annoncé, ce qui a fuité et ce qui a été retiré. Chaque fiche dit d’où vient l’information.')}
      >
        <div className="expo-ships">
          {e.ships.map((s) => (
            <article key={s.name} className={`card expo-ship expo-ship--${s.status}`}>
              <div className="expo-ship-head">
                <div>
                  <small>{s.maker}</small>
                  <h3 className="card-title">
                    <Linked text={s.name} />
                  </h3>
                </div>
                <Sure s={s.status} />
              </div>
              <p>
                <Linked text={t(s.text)} />
              </p>
            </article>
          ))}
        </div>
      </Section>

      {e.shop.length ? (
        <Section
          id="shop"
          eyebrow={t('Boutique')}
          title={t('En vente pendant le salon')}
          intro={t('Jour par jour, ce que la boutique officielle a vendu. Prix hors taxes. Le Warbond se paie en argent neuf, pas avec du crédit de boutique.')}
          aside={<MoreLink href="/trade/promos">{t('Toutes les promos en cours')}</MoreLink>}
        >
          <ExpoShop e={e} now={now} />
        </Section>
      ) : null}

      <Section id="rewards" title={t('À récupérer pendant le salon')} stacked>
        <ul className="ig-tips">
          {e.rewards.map((f) => (
            <li key={f.text}>
              <Icon name="i-gem" size={16} />
              <span>
                <Sure s={f.status} /> <Linked text={t(f.text)} />
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="patch"
        eyebrow={<>Alpha {e.patch.version}</>}
        title={t('Le patch {version}, celui de l’IAE', { version: e.patch.version })}
        intro={t(e.patch.status)}
      >
        <div className="chips expo-builds">
          {e.patch.builds.map((b) => (
            <span key={b.build} className="chip" title={`${e.patch.version}-${b.env ?? 'PTU'}.${b.build}`}>
              {dayMonth(day(b.date)).day} {dayMonth(day(b.date)).month} · {t(b.who)}
            </span>
          ))}
        </div>
        <div className="expo-patch">
          {e.patch.groups.map((g) => (
            <div key={g.title} className="expo-patch-group">
              <h3>
                <Icon name={g.icon} size={18} /> {t(g.title)}
              </h3>
              <ul>
                {g.items.map((it) => (
                  <li key={it}>
                    <Linked text={t(it)} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="past-note">
          {e.patch.live
            ? t('Relevé dans les notes officielles de la version en ligne, celles du PTU et les fichiers du jeu.')
            : t('Relevé dans les notes du PTU et les fichiers du jeu : tout peut encore bouger avant la mise en ligne.')}
        </p>
      </Section>

      <Section
        id="story"
        eyebrow={t('Lore')}
        title={t('Trois siècles de salon')}
        intro={t('Dans l’univers du jeu, l’IAE est le plus vieux salon aéronautique de l’humanité. Son histoire, en quelques dates.')}
      >
        <ol className="expo-lore">
          {e.lore.map((l) => (
            <li key={l.year}>
              <b>{l.year}</b>
              <p>
                <Linked text={t(l.text)} />
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title={t('À savoir')}>
        <ul className="ig-tips">
          {e.tips.map((tip) => (
            <li key={tip}>
              <Icon name="i-check" size={16} />
              <span>
                <Linked text={t(tip)} />
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t('Questions fréquentes')}>
        <div className="ig-faq">
          {e.faq.map((f) => (
            <div key={f.q}>
              <b>{t(f.q)}</b>
              <p>
                <Linked text={t(f.a)} />
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section title={t('Sources')}>
        <ul className="expo-sources">
          {e.sources.map((s) => (
            <li key={s.url}>
              <a className="link-more" href={s.url} target="_blank" rel="noreferrer">
                {t(s.label)} <Icon name="i-external" size={13} />
              </a>
            </li>
          ))}
        </ul>
        <p className="past-note">
          {t(
            'Officiel : annoncé par l’éditeur. Leak : vu dans les fichiers du jeu ou un build de test. Rumeur : déduit d’indices. Retiré : prévu, puis enlevé.',
          )}
        </p>
      </Section>
    </>
  )
}
