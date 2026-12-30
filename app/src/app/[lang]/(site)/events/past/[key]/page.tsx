import type { Metadata } from 'next'
import Link from '@/components/link'
import { notFound } from 'next/navigation'
import { Icon } from '@/components/icon'
import { KeyStat } from '@/components/infographic'
import { Breadcrumbs } from '@/components/json-ld'
import { PastTierSteps } from '@/components/past-event'
import { Pic } from '@/components/pic'
import { TrackView } from '@/components/track-view'
import { pastEvent, pastEvents } from '@/lib/data'
import { amount, rewardCount, tierCount, UNIT_LABEL } from '@/lib/events/past'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageMeta } from '@/lib/seo'
import { dateRange, nb, plural } from '@/lib/ui'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

type Props = { params: Promise<{ key: string }> }

export const dynamicParams = false
export function generateStaticParams() {
  return pastEvents().map((e) => ({ key: e.key }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const e = pastEvent((await params).key)
  if (!e) return { title: t('Événement passé') }
  return pageMeta({
    title: t('{name} : paliers et récompenses de l’événement — Star Citizen', { name: e.name }),
    description: t('{name}, événement terminé de Star Citizen : {intro}', { name: e.name, intro: t(e.intro) }),
    path: `/events/past/${e.key}`,
    image: e.image,
  })
}

const day = (s: string) => new Date(`${s}T12:00:00Z`)

export default async function PastEventPage({ params }: Props) {
  await initLang()
  const e = pastEvent((await params).key)
  if (!e) notFound()
  const top = e.tracks.flatMap((tr) => tr.tiers).reduce<number | null>((m, x) => (x.at != null && (m == null || x.at > m) ? x.at : m), null)

  return (
    <>
      <WidePage />
      <Breadcrumbs
        trail={[
          [t('Événements'), '/events'],
          [e.name, `/events/past/${e.key}`],
        ]}
      />
      <TrackView event="past_event_viewed" props={{ event_key: e.key, event_name: e.name }} />
      <Link className="back" href="/events">
        ← {t('Événements')}
      </Link>

      <PageHead className="ig-head" eyebrow={t('Événement passé')} title={e.name}>
        <div className="chips ig-head-chips">
          <span className="chip chip--ended">{t('Terminé')}</span>
          <span className="chip">{dateRange(day(e.start), day(e.end))}</span>
          {e.patch ? <span className="chip">Alpha {e.patch}</span> : null}
          <span className="chip chip--violet">{t(UNIT_LABEL[e.unit])}</span>
        </div>
        <div className="ig-stats">
          {top != null ? <KeyStat value={amount(e.unit, top)} label={t('pour tout débloquer')} icon="i-arrow-up" tone="tone-cyan" /> : null}
          <KeyStat value={String(tierCount(e))} label={plural(tierCount(e), 'palier')} icon="i-hex" tone="tone-amber" />
          <KeyStat value={String(rewardCount(e))} label={t('récompenses')} icon="i-gem" tone="tone-violet" />
        </div>
        <div className="past-hero">
          <Pic src={e.image} alt={e.name} icon="i-event" eager sizes="(max-width: 1280px) 100vw, 1240px" />
        </div>
      </PageHead>

      {/* side by side on a wide screen (src/styles/wide-pages.css) */}
      <div className="ig-tracks">
        {e.tracks.map((tr) => (
          <section key={tr.id} className={`ig-track tone-${tr.tone}`} id={tr.id}>
            <div className="ig-track-head">
              <span className="ig-track-icon">
                <Icon name="i-gem" size={24} />
              </span>
              <div>
                <h2>{t(tr.name)}</h2>
                <p>
                  {t(e.how)} · {nb(tr.tiers.length, 'palier')}
                </p>
                {tr.note ? <p className="past-note">{t(tr.note)}</p> : null}
              </div>
            </div>
            <PastTierSteps e={e} track={tr} />
          </section>
        ))}
      </div>

      <p className="muted past-note" style={{ marginTop: 28 }}>
        {t(
          'Récompenses relevées sur les pages de l’événement de la communauté (starcitizen.tools). Un événement peut revenir sous une autre forme : les prochains sont sur la page',
        )}{' '}
        <Link href="/events" className="link-more">
          {t('Événements')}
        </Link>
        .
      </p>
    </>
  )
}
