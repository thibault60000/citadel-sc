import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/json-ld'
import Link from '@/components/link'
import { notFound } from 'next/navigation'
import { Icon } from '@/components/icon'
import { Linked } from '@/components/linked'
import { TrackView } from '@/components/track-view'
import { KeyStat, PickCard, TRACK_ICON, TRACK_TONE, TierSteps, UnlockLadder } from '@/components/infographic'
import { dropsWindow, guide, guides, guideWindow } from '@/lib/data'
import { dateRange, dayMonth, nb, num, untilParts } from '@/lib/ui'
import { pageMeta } from '@/lib/seo'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'
import { PageHead } from '@/components/page-head'

export const revalidate = 10800
// any other key is a real 404, not an empty page
export const dynamicParams = false
export function generateStaticParams() {
  return guides().map((g) => ({ key: g.key }))
}

type Props = { params: Promise<{ key: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const g = guide((await params).key)
  if (!g) return { title: t('Guide') }
  return pageMeta({
    title: t('{name} : guide, paliers et récompenses — Star Citizen', { name: g.name }),
    description: t('Guide {name} : {intro}', { name: g.name, intro: t(g.intro) }),
    path: `/events/guide/${g.key}`,
    image: g.image,
  })
}

export default async function GuidePage({ params }: Props) {
  await initLang()
  const g = guide((await params).key)
  if (!g) notFound()
  const now = new Date()
  const { startsAt: start, endsAt: end, live, overdue } = guideWindow(g, now)
  const left = end && !overdue ? untilParts(end, now) : null
  const drops = g.twitch ? { ...g.twitch, ...dropsWindow(g.twitch, now) } : null
  const careers = g.tracks.filter((tr) => tr.id !== 'total')
  const total = g.tracks.find((tr) => tr.id === 'total')
  const rewardCount = g.tracks.reduce((n, tr) => n + tr.tiers.reduce((m, x) => m + x.rewards.length, 0), 0)

  return (
    <>
      <WidePage />
      <Breadcrumbs
        trail={[
          [t('Événements'), '/events'],
          [g.name, `/events/guide/${g.key}`],
        ]}
      />
      <TrackView event="event_guide_viewed" props={{ event_key: g.key, event_name: g.name, live, days_left: live && left ? left.days : null }} />
      <Link className="back" href="/events">
        ← {t('Événements')}
      </Link>

      <PageHead className="ig-head" eyebrow={t("Guide de l'événement")} title={g.name}>
        <p>{t(g.intro)}</p>
        <div className="chips ig-head-chips">
          {live ? (
            <span className="chip chip--green">
              <span className="live-dot" /> {t('En cours')}
            </span>
          ) : null}
          {start && end ? <span className="chip">{dateRange(start, end)}</span> : null}
          {live && left ? <span className="chip chip--amber">{t('Encore {days} j {hours} h', { days: left.days, hours: left.hours })}</span> : null}
          {g.endTentative && end ? (
            <span className="chip chip--amber" title={t('Date relayée par les joueurs, pas encore publiée par l’éditeur')}>
              {overdue ? t('Fin annoncée dépassée : vérifie dans le mobiGlas') : t('Fin non confirmée officiellement')}
            </span>
          ) : null}
          {drops && !drops.over ? (
            <a className="chip chip--violet" href="#twitch">
              {t('Twitch Drops jusqu’au {day} {month}', { day: dayMonth(drops.endsAt).day, month: dayMonth(drops.endsAt).month })}
            </a>
          ) : null}
        </div>
        <div className="ig-stats">
          {careers.map((tr) => (
            <KeyStat
              key={tr.id}
              value={num(tr.cap)}
              label={t('points en {track}', { track: t(tr.name) })}
              icon={TRACK_ICON[tr.id]}
              tone={TRACK_TONE[tr.id]}
              href={`#${tr.id}`}
            />
          ))}
          {total ? <KeyStat value={num(total.cap)} label={t('au total')} icon={TRACK_ICON.total} tone={TRACK_TONE.total} href="#total" /> : null}
          <KeyStat value={String(rewardCount)} label={t('récompenses permanentes')} icon="i-gem" tone="tone-violet" />
        </div>
      </PageHead>

      {/* side by side on a wide screen (src/styles/wide-pages.css) */}
      <div className="ig-tracks">
        {g.tracks.map((tr) => {
          const picks = g.picks.filter((p) => p.track === tr.id)
          return (
            <section key={tr.id} className={`ig-track ${TRACK_TONE[tr.id]}`} id={tr.id}>
              <div className="ig-track-head">
                <span className="ig-track-icon">
                  <Icon name={TRACK_ICON[tr.id]} size={24} />
                </span>
                <div>
                  <h2>{tr.id === 'total' ? t('Total de l’événement') : t('Piste {track}', { track: t(tr.name) })}</h2>
                  <p>
                    {tr.id === 'total'
                      ? t('Se remplit tout seul avec les points des trois pistes.')
                      : `${nb(tr.contracts.length, 'contrat')} · ${t('{points} points pour tout débloquer', { points: num(tr.cap) })}`}
                  </p>
                </div>
              </div>

              <TierSteps track={tr} />

              {picks.length ? (
                <div className="ig-picks">
                  {picks.map((p) => (
                    <PickCard key={p.contract} pick={p} track={tr} contract={tr.contracts.find((c) => c.name === p.contract)} />
                  ))}
                </div>
              ) : null}

              {tr.contracts.length ? (
                <details className="ig-more">
                  <summary>{t("Tous les contrats de la piste, dans l'ordre de déblocage")}</summary>
                  <UnlockLadder track={tr} />
                </details>
              ) : null}
            </section>
          )
        })}
      </div>

      {drops ? (
        <Section
          id="twitch"
          eyebrow={drops.live ? t('En cours sur Twitch') : drops.over ? t('Terminé') : t('Bientôt sur Twitch')}
          title={t('Twitch Drops : {reward}', { reward: t(drops.reward) })}
          intro={
            <>
              {dateRange(drops.startsAt, drops.endsAt)} · {t('{hours} h de visionnage · gratuit.', { hours: drops.hours })} {t(drops.about)}
            </>
          }
        >
          <ul className="ig-tips">
            {drops.steps.map((step) => (
              <li key={step}>
                <Icon name="i-check" size={16} />
                {t(step)}
              </li>
            ))}
            {drops.note ? (
              <li>
                <Icon name="i-alert" size={16} />
                {t(drops.note)}
              </li>
            ) : null}
          </ul>
          <p style={{ marginTop: 12 }}>
            <a className="link-more" href={drops.url} target="_blank" rel="noreferrer">
              {t('Annonce des Twitch Drops')} →
            </a>
          </p>
        </Section>
      ) : null}

      {g.tips.length ? (
        <Section id="tips" title={t('À savoir')}>
          <ul className="ig-tips">
            {g.tips.map((tip) => (
              <li key={tip}>
                <Icon name="i-check" size={16} />
                <span>
                  <Linked text={t(tip)} />
                </span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {g.faq.length ? (
        <Section id="faq" title={t('Questions fréquentes')}>
          <div className="ig-faq">
            {g.faq.map((f) => (
              <div key={f.q}>
                <b>{t(f.q)}</b>
                <p>
                  <Linked text={t(f.a)} />
                </p>
              </div>
            ))}
          </div>
        </Section>
      ) : null}
    </>
  )
}
