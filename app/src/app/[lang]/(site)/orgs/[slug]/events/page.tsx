import type { Metadata } from 'next'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageOrg } from '@/lib/orgs/page'
import { can, events, type EventRow } from '@/lib/orgs/db'
import { EVENT_KIND_LABEL, isEventKind } from '@/lib/orgs/model'
import Link from '@/components/link'
import { When } from '@/components/orgs/org-ui'
import { sized } from '@/lib/images/key'
import { nb } from '@/lib/ui'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  await initLang()
  const { org } = await pageOrg((await params).slug)
  return { title: org ? `${t('Événements')} · ${org.name}` : t('Organisation'), robots: { index: false, follow: false } }
}

function EventLine({ e, base }: { e: EventRow; base: string }) {
  return (
    <Link href={`${base}/events/${e.id}`} className={`org-event panel${e.cancelled ? ' is-cancelled' : ''}`}>
      <span className="org-event-date">
        <When iso={e.startsAt.toISOString()} mode="short" />
      </span>
      <span className="org-event-pic">{e.place?.i ? <img src={sized(e.place.i, 320)} alt="" loading="lazy" /> : null}</span>
      <span className="org-event-body">
        <span className="org-kicker org-tone-green">
          {isEventKind(e.kind) ? t(EVENT_KIND_LABEL[e.kind]) : e.kind}
          {e.cancelled ? ` · ${t('Annulé')}` : ''}
        </span>
        <b>{e.title}</b>
        <span className="org-mono org-dim">
          {[
            e.place?.t,
            nb(e.yes, 'inscrit', 'inscrits'),
            e.maybe ? t('{n} peut-être', { n: e.maybe }) : null,
            e.requirements.length ? nb(e.requirements.length, 'prérequis', 'prérequis') : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </span>
    </Link>
  )
}

export default async function OrgEvents({ params }: { params: Promise<{ slug: string }> }) {
  await initLang()
  const { me, org, member } = await pageOrg((await params).slug)
  if (!me || !org || !member) return null
  const [next, past] = await Promise.all([events(org.id, 'upcoming'), events(org.id, 'past', 20)])
  const base = `/orgs/${org.slug}`
  return (
    <>
      <div className="org-section-head">
        <h2 className="org-h1">{t('Événements')}</h2>
        {can(member, 'events') ? (
          <Link className="btn" href={`${base}/events/new`}>
            {t('Nouvel événement')}
          </Link>
        ) : null}
      </div>
      {next.length ? (
        <div className="org-list">
          {next.map((e) => (
            <EventLine key={e.id} e={e} base={base} />
          ))}
        </div>
      ) : (
        <p className="panel org-pad muted">{t('Aucun événement prévu.')}</p>
      )}
      {past.length ? (
        <section className="org-block">
          <h3 className="org-h3">{t('Passés')}</h3>
          <div className="org-list org-list--past">
            {past.map((e) => (
              <EventLine key={e.id} e={e} base={base} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  )
}
