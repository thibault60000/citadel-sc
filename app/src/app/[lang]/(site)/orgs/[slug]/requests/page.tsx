import type { Metadata } from 'next'
import { initLang } from '@/i18n/server'
import { msg, t } from '@/i18n/runtime'
import { pageOrg } from '@/lib/orgs/page'
import { can, contributions, requests, sharedDocs, topContributors, type RequestRow } from '@/lib/orgs/db'
import { GROUP_TONE, isUnit, REQUEST_GROUP_LABEL, REQUEST_GROUPS, requestGroup, UNIT_LABEL, type RequestGroup } from '@/lib/orgs/model'
import { helpFor, pool } from '@/lib/orgs/shared'
import Link from '@/components/link'
import { GameChip, When } from '@/components/orgs/org-ui'
import { ContributeBox, ContributionActions, RequestAdmin, RequestForm } from '@/components/orgs/request-actions'
import { nb, num } from '@/lib/ui'
import { sized } from '@/lib/images/key'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  await initLang()
  const { org } = await pageOrg((await params).slug)
  return { title: org ? `${t('Demandes')} · ${org.name}` : t('Organisation'), robots: { index: false, follow: false } }
}

const STATUS_LABEL: Record<string, string> = { done: msg('Atteinte'), closed: msg('Close') }

export default async function OrgRequests({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ g?: string; s?: string; new?: string }>
}) {
  await initLang()
  const { me, org, member } = await pageOrg((await params).slug)
  if (!me || !org || !member) return null
  const sp = await searchParams
  const finished = sp.s === 'finished'
  const group = (REQUEST_GROUPS as readonly string[]).includes(sp.g ?? '') ? (sp.g as RequestGroup) : null
  const [all, docs, top] = await Promise.all([requests(org.id, finished ? 'finished' : 'open'), sharedDocs(org.id), topContributors(org.id)])
  const list = group ? all.filter((q) => requestGroup(q.item?.k) === group) : all
  const contribs = await contributions(list.map((q) => q.id))
  const shared = pool(docs)
  const manage = can(member, 'requests')
  const validate = can(member, 'validate')
  const base = `/orgs/${org.slug}/requests`
  const link = (g: string | null, s: boolean) => {
    const p = new URLSearchParams()
    if (g) p.set('g', g)
    if (s) p.set('s', 'finished')
    const q = p.toString()
    return q ? `${base}?${q}` : base
  }
  const counts = new Map<string, number>()
  for (const q of all) counts.set(requestGroup(q.item?.k), (counts.get(requestGroup(q.item?.k)) ?? 0) + 1)
  // open requests where the visitor's fleet or blueprints make them a helper
  const mine = finished ? [] : all.filter((q) => helpFor(q.item, shared).helpers.some((h) => h.name === me.name)).slice(0, 4)
  const unitOf = (q: RequestRow) => (isUnit(q.unit) ? t(UNIT_LABEL[q.unit]) : q.unit)
  return (
    <>
      <div className="org-section-head">
        <div>
          <h2 className="org-h1">{t('Ce dont l’orga a besoin')}</h2>
          <p className="muted">
            {t('Minerais, composants, marchandises, objets à fabriquer : engage-toi sur une part, un officier confirme quand c’est remis.')}
          </p>
        </div>
      </div>
      {manage && !finished ? (
        <details className="panel org-pad org-new-request" id="new" open={sp.new === '1' || undefined}>
          <summary className="btn">+ {t('Nouvelle demande')}</summary>
          <RequestForm slug={org.slug} />
        </details>
      ) : null}

      <div className="org-filters">
        <div className="org-seg" role="group" aria-label={t('État')}>
          <Link href={link(group, false)} aria-current={!finished ? 'page' : undefined}>
            {t('Ouvertes')}
          </Link>
          <Link href={link(group, true)} aria-current={finished ? 'page' : undefined}>
            {t('Terminées')}
          </Link>
        </div>
        <div className="chips">
          <Link className="org-chip" href={link(null, finished)} aria-pressed={!group}>
            {t('Tout')} <span className="org-mono">{all.length}</span>
          </Link>
          {REQUEST_GROUPS.filter((g) => counts.get(g)).map((g) => (
            <Link key={g} className="org-chip" href={link(g, finished)} aria-pressed={group === g}>
              {t(REQUEST_GROUP_LABEL[g])} <span className="org-mono">{counts.get(g)}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="org-split org-split--main">
        <div className="org-main">
          {list.length ? (
            list.map((q) => {
              const g = requestGroup(q.item?.k)
              const help = helpFor(q.item, shared)
              const own = contribs.filter((c) => c.requestId === q.id)
              const left = Math.max(0, q.quantity - q.delivered - q.pledged)
              const done = Math.min(100, (q.delivered / q.quantity) * 100)
              const promised = Math.min(100 - done, (q.pledged / q.quantity) * 100)
              return (
                <article key={q.id} id={q.id} className="panel org-request">
                  <header className="org-request-head">
                    <span className="org-request-pic">{q.item?.i ? <img src={sized(q.item.i, 320)} alt="" loading="lazy" /> : null}</span>
                    <div className="org-grow">
                      <p className="org-kicker" style={{ color: GROUP_TONE[g] }}>
                        {t(REQUEST_GROUP_LABEL[g])}
                        {q.urgent ? <span className="org-tone-red"> · {t('Urgent')}</span> : null}
                        {q.due ? (
                          <span className="org-dim">
                            {' '}
                            · {t('Pour le')} <When iso={`${q.due}T12:00:00Z`} mode="date" />
                          </span>
                        ) : null}
                        {q.status !== 'open' ? <span className="org-dim"> · {t(STATUS_LABEL[q.status] ?? q.status)}</span> : null}
                      </p>
                      <h3 className="org-request-title">{q.title}</h3>
                      {q.item ? <GameChip link={q.item} /> : null}
                      {q.note ? <p className="org-prose org-small">{q.note}</p> : null}
                    </div>
                    <div className="org-request-count">
                      <b className="org-mono">
                        {num(q.delivered)}
                        <span className="org-dim"> / {num(q.quantity)}</span>
                      </b>
                      <span className="org-dim org-small">{unitOf(q)}</span>
                    </div>
                  </header>
                  <span className="org-bar org-bar--l" title={t('{a} remis, {b} promis', { a: num(q.delivered), b: num(q.pledged) })}>
                    <i style={{ width: `${done}%` }} />
                    <i className="org-bar-pledged" style={{ width: `${promised}%` }} />
                  </span>
                  <p className="org-mono org-dim org-small">
                    {t('{a} remis', { a: num(q.delivered) })} · {t('{b} promis', { b: num(q.pledged) })} · {t('{c} restants', { c: num(left) })}
                    {q.creatorName ? ` · ${t('demandé par {name}', { name: q.creatorName })}` : ''}
                  </p>

                  <div className="org-request-grid">
                    <div>
                      <p className="org-label">{t('Contributions')}</p>
                      {own.length ? (
                        <ul className="org-contribs">
                          {own.map((c) => (
                            <li key={c.id} className={c.status === 'delivered' ? 'is-delivered' : ''}>
                              <b>{c.name}</b>
                              <span className="org-mono">
                                {num(c.quantity)} {unitOf(q)}
                              </span>
                              <span className={c.status === 'delivered' ? 'chip chip--green' : 'chip'}>
                                {c.status === 'delivered' ? t('Remis') : t('Promis')}
                              </span>
                              <ContributionActions
                                slug={org.slug}
                                id={c.id}
                                mine={c.userId === me.id}
                                validate={validate}
                                delivered={c.status === 'delivered'}
                              />
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="muted org-small">{t('Personne pour l’instant : sois le premier.')}</p>
                      )}
                      {q.status === 'open' && left > 0 ? <ContributeBox slug={org.slug} id={q.id} unit={q.unit} left={left} /> : null}
                    </div>
                    {q.status === 'open' && (help.where.length || help.tools.length || help.helpers.length || help.costs.length) ? (
                      <div className="org-help">
                        <p className="org-label org-tone-yellow">{t('Coup de main · où le trouver')}</p>
                        {help.where.length ? (
                          <ul className="org-help-list">
                            {help.where.map((w, i) => (
                              <li key={i}>
                                {w.href ? <Link href={w.href}>{w.label}</Link> : <b>{w.label}</b>}
                                {w.detail ? <span className="org-mono org-dim"> {w.detail}</span> : null}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                        {help.costs.length ? (
                          <>
                            <p className="org-label">
                              {q.unit === 'u' ? t('Ce que coûtent les {n} à fabriquer', { n: num(q.quantity) }) : t('Ce que coûte une fabrication')}
                            </p>
                            <ul className="org-help-list">
                              {help.costs.map((c, i) => (
                                <li key={i}>
                                  {c.href ? <Link href={c.href}>{c.material}</Link> : <b>{c.material}</b>}{' '}
                                  <span className="org-mono org-dim">
                                    {num(c.quantity * (q.unit === 'u' ? q.quantity : 1), 2)} {c.unit === 'unit' ? t('unités') : c.unit}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </>
                        ) : null}
                        {help.helpers.length ? (
                          <p className="org-small">
                            <span className="org-dim">{t('Peuvent aider')} · </span>
                            {help.helpers.map((h) => `${h.name} (${t(h.why)})`).join(', ')}
                          </p>
                        ) : null}
                        {help.tools.length ? (
                          <p className="chips">
                            {help.tools.map((x) => (
                              <Link key={x.href} className="chip" href={x.href}>
                                {t(x.label)} →
                              </Link>
                            ))}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  {manage ? (
                    <RequestAdmin
                      slug={org.slug}
                      status={q.status}
                      initial={{
                        id: q.id,
                        title: q.title,
                        item: q.item,
                        quantity: q.quantity,
                        unit: isUnit(q.unit) ? q.unit : 'u',
                        note: q.note,
                        urgent: q.urgent,
                        due: q.due,
                      }}
                    />
                  ) : null}
                </article>
              )
            })
          ) : (
            <p className="panel org-pad muted">{finished ? t('Aucune demande terminée.') : t('Aucune demande ouverte.')}</p>
          )}
        </div>
        <aside className="org-side">
          {mine.length ? (
            <section className="panel org-pad">
              <p className="org-label org-tone-yellow">{t('Tu peux aider')}</p>
              <ul className="org-people">
                {mine.map((q) => (
                  <li key={q.id}>
                    <a href={`#${q.id}`}>{q.title}</a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section className="panel org-pad">
            <p className="org-label">{t('Les plus généreux, 30 jours')}</p>
            {top.length ? (
              <ol className="org-people">
                {top.map((p) => (
                  <li key={p.name}>
                    <b>{p.name}</b>
                    <span className="org-mono org-dim">{nb(p.count, 'remise', 'remises')}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted org-small">{t('Pas encore de remise ce mois-ci.')}</p>
            )}
          </section>
          <section className="panel org-pad">
            <p className="org-label">{t('Comment ça marche')}</p>
            <ol className="org-steps org-small">
              <li>{t('Tu t’engages sur une quantité : elle compte comme promise.')}</li>
              <li>{t('Tu remets la marchandise en jeu à un officier.')}</li>
              <li>{t('Il confirme : ta part passe en remise et la barre avance.')}</li>
            </ol>
          </section>
        </aside>
      </div>
    </>
  )
}
