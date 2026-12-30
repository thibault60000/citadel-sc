import type { Metadata } from 'next'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageOrg } from '@/lib/orgs/page'
import { activity, can, events, members, requests, sharedDocs, type ActivityRow } from '@/lib/orgs/db'
import { EVENT_KIND_LABEL, GROUP_TONE, REQUEST_GROUP_LABEL, requestGroup, UNIT_LABEL, isEventKind, isUnit } from '@/lib/orgs/model'
import { pool } from '@/lib/orgs/shared'
import Link, { MoreLink } from '@/components/link'
import { career } from '@/lib/ui'
import { When } from '@/components/orgs/org-ui'
import { ShareToggles } from '@/components/orgs/members-admin'
import { nb, num } from '@/lib/ui'
import { sized } from '@/lib/images/key'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  await initLang()
  const { org } = await pageOrg((await params).slug)
  return { title: org ? org.name : t('Organisation'), robots: { index: false, follow: false } }
}

function activityText(a: ActivityRow): string {
  const d = a.data
  switch (a.kind) {
    case 'created':
      return t('a créé l’organisation')
    case 'joined':
      return t('a rejoint l’organisation')
    case 'left':
      return t('a quitté l’organisation')
    case 'kicked':
      return t('a exclu {name}', { name: String(d.name ?? '') })
    case 'promoted':
      return t('a nommé {name} au rang {rank}', { name: String(d.name ?? ''), rank: String(d.rank ?? '') })
    case 'event':
      return t('a créé l’événement « {title} »', { title: String(d.title ?? '') })
    case 'request':
      return t('a ouvert la demande « {title} »', { title: String(d.title ?? '') })
    case 'pledged':
      return t('s’engage à apporter {q} {unit} pour « {title} »', {
        q: num(Number(d.quantity)),
        unit: String(d.unit === 'u' ? t('unités') : d.unit),
        title: String(d.title ?? ''),
      })
    case 'delivered':
      return t('a remis {q} {unit} pour « {title} »', {
        q: num(Number(d.quantity)),
        unit: String(d.unit === 'u' ? t('unités') : d.unit),
        title: String(d.title ?? ''),
      })
    case 'transferred':
      return t('a passé la main à {name}', { name: String(d.to ?? '') })
    case 'updated':
      return t('a modifié l’organisation')
    default:
      return ''
  }
}

export default async function OrgOverview({ params }: { params: Promise<{ slug: string }> }) {
  await initLang()
  const { me, org, member } = await pageOrg((await params).slug)
  if (!me || !org || !member) return null
  const [next, open, people, docs, feed] = await Promise.all([
    events(org.id, 'upcoming', 3),
    requests(org.id, 'open'),
    members(org.id),
    sharedDocs(org.id),
    activity(org.id),
  ])
  const shared = pool(docs)
  const careers = new Map<string, number>()
  for (const s of shared.ships) careers.set(s.career ?? 'Autre', (careers.get(s.career ?? 'Autre') ?? 0) + s.count)
  const shipTotal = shared.ships.reduce((n, s) => n + s.count, 0)
  const ev = next.filter((e) => !e.cancelled)[0]
  const base = `/orgs/${org.slug}`
  return (
    <>
      {org.description ? <p className="org-prose org-lead">{org.description}</p> : null}
      <div className="org-stats">
        <div>
          <b>{people.length}</b>
          <span>{t('Membres')}</span>
        </div>
        <div>
          <b>{shipTotal}</b>
          <span>{t('Vaisseaux partagés')}</span>
        </div>
        <div>
          <b>{shared.blueprints.length}</b>
          <span>{t('Plans de fabrication')}</span>
        </div>
        <div>
          <b>{next.filter((e) => !e.cancelled).length}</b>
          <span>{t('Événements à venir')}</span>
        </div>
        <div>
          <b>{open.length}</b>
          <span>{t('Demandes ouvertes')}</span>
        </div>
      </div>

      <div className="org-split org-split--main">
        <div className="org-main">
          <section>
            <div className="org-section-head">
              <h2>{t('Prochain événement')}</h2>
              <MoreLink href={`${base}/events`}>{t('Tous')}</MoreLink>
            </div>
            {ev ? (
              <Link href={`${base}/events/${ev.id}`} className="org-next panel">
                <span className="org-next-pic">{ev.place?.i ? <img src={sized(ev.place.i, 640)} alt="" /> : null}</span>
                <span className="org-next-body">
                  <span className="org-kicker org-tone-green">{isEventKind(ev.kind) ? t(EVENT_KIND_LABEL[ev.kind]) : ev.kind}</span>
                  <b className="org-next-title">{ev.title}</b>
                  <span className="chips">
                    <span className="chip">
                      <When iso={ev.startsAt.toISOString()} mode="short" />
                    </span>
                    {ev.place ? <span className="chip">{ev.place.t}</span> : null}
                    <span className="chip">{nb(ev.yes, 'inscrit', 'inscrits')}</span>
                  </span>
                </span>
              </Link>
            ) : (
              <p className="panel org-pad muted">
                {t('Aucun événement prévu.')} {can(member, 'events') ? <Link href={`${base}/events/new`}>{t('En créer un')}</Link> : null}
              </p>
            )}
          </section>

          <section>
            <div className="org-section-head">
              <h2>{t('Demandes de l’orga')}</h2>
              <MoreLink href={`${base}/requests`}>{t('Toutes')}</MoreLink>
            </div>
            {open.length ? (
              <div className="org-req-mini">
                {open.slice(0, 4).map((q) => {
                  const g = requestGroup(q.item?.k)
                  const pct = Math.min(100, (q.delivered / q.quantity) * 100)
                  return (
                    <Link key={q.id} href={`${base}/requests#${q.id}`} className="panel org-pad">
                      <span className="org-req-top">
                        <b>{q.title}</b>
                        <span className="org-kicker" style={{ color: GROUP_TONE[g] }}>
                          {t(REQUEST_GROUP_LABEL[g])}
                        </span>
                      </span>
                      <span className="org-bar">
                        <i style={{ width: `${pct}%` }} />
                      </span>
                      <span className="org-req-top org-mono org-dim">
                        <span>
                          {num(q.delivered)} / {num(q.quantity)} {isUnit(q.unit) ? t(UNIT_LABEL[q.unit]) : q.unit}
                        </span>
                        {q.urgent ? <span className="org-tone-red">{t('Urgent')}</span> : null}
                      </span>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <p className="panel org-pad muted">{t('Aucune demande ouverte.')}</p>
            )}
          </section>

          <section>
            <div className="org-section-head">
              <h2>{t('La flotte par métier')}</h2>
              <MoreLink href={`${base}/fleet`}>{t('Voir la flotte')}</MoreLink>
            </div>
            {shipTotal ? (
              <div className="panel org-careers">
                {[...careers]
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 8)
                  .map(([c, n]) => (
                    <div key={c}>
                      <b>{n}</b>
                      <span>{c === 'Autre' ? t('Autre') : career(c)}</span>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="panel org-pad muted">
                {t('Personne ne partage encore sa flotte. Ajoute tes vaisseaux dans Ma flotte, connecté : ils apparaissent ici.')}
              </p>
            )}
          </section>
        </div>

        <aside className="org-side">
          <section className="panel org-pad">
            <p className="org-label">{t('Ton rang')}</p>
            <p className="org-rank-name">{member.rank.name}</p>
            <ShareToggles slug={org.slug} fleet={member.shareFleet} blueprints={member.shareBlueprints} />
            <p className="muted org-small">
              <Link href="/fleet">{t('Ma flotte')}</Link> · <Link href="/crafting">{t('Mes plans')}</Link>
            </p>
          </section>
          <section className="panel org-pad">
            <p className="org-label">{t('Membres')}</p>
            <ul className="org-people">
              {people.slice(0, 6).map((p) => (
                <li key={p.userId}>
                  <b>{p.name}</b>
                  <span className={p.founder ? 'org-mono org-tone-yellow' : 'org-mono org-dim'}>{p.rankName}</span>
                </li>
              ))}
            </ul>
            <MoreLink href={`${base}/members`}>{t('Les {n} membres', { n: people.length })}</MoreLink>
          </section>
          {feed.length ? (
            <section className="panel org-pad">
              <p className="org-label">{t('Activité')}</p>
              <ul className="org-feed">
                {feed.map((a, i) => (
                  <li key={i}>
                    <b>{a.name ?? t('Un ancien membre')}</b> {activityText(a)}
                    <small>
                      <When iso={a.at.toISOString()} mode="short" />
                    </small>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>
    </>
  )
}
