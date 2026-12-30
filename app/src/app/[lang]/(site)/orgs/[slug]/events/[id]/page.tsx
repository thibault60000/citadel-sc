import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageOrg } from '@/lib/orgs/page'
import { can, eventById, rsvps, userDoc } from '@/lib/orgs/db'
import { EVENT_KIND_LABEL, isEventKind, isRsvp, linkSlug, REQ_TYPE_LABEL, type Requirement } from '@/lib/orgs/model'
import { blueprintsOf, fleetOf } from '@/lib/orgs/shared'
import { crafting } from '@/lib/data'
import Link from '@/components/link'
import { Countdown, GameChip, When } from '@/components/orgs/org-ui'
import { EventAdmin, RsvpBox } from '@/components/orgs/event-actions'
import { sized } from '@/lib/images/key'
import { shipUrlSlug } from '@/lib/ships/url'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string; id: string }> }): Promise<Metadata> {
  await initLang()
  const p = await params
  const { org, member } = await pageOrg(p.slug)
  const e = org && member ? await eventById(org.id, p.id) : null
  return { title: e ? e.title : t('Événement'), robots: { index: false, follow: false } }
}

// whether the visitor's fleet and blueprints meet a prerequisite (null when there is nothing to say)
function mine(r: Requirement, ships: Set<string>, plans: Set<string>): 'ok' | 'missing' | 'plan' | null {
  if (!r.link) return null
  const ship = linkSlug(r.link, 'ship')
  if (ship) return ships.has(ship) ? 'ok' : 'missing'
  const bp = linkSlug(r.link, 'blueprint')
  if (bp) return plans.has(bp) ? 'ok' : 'missing'
  // for gear, owning the blueprint that makes it counts
  const plan = crafting().blueprints.find((b) => b.gearSlug && r.link!.h.endsWith(`/${b.gearSlug}`))
  if (plan && plans.has(plan.slug)) return 'plan'
  return null
}

const TYPE_TONE: Record<string, string> = {
  ship: 'org-tone-blue',
  gear: 'org-tone-violet',
  item: 'org-tone-amber',
  place: 'org-tone-green',
  skill: '',
  other: '',
}

export default async function OrgEvent({ params }: { params: Promise<{ slug: string; id: string }> }) {
  await initLang()
  const p = await params
  const { me, org, member } = await pageOrg(p.slug)
  if (!me || !org || !member) return null
  const e = await eventById(org.id, p.id)
  if (!e) notFound()
  const [answers, doc] = await Promise.all([rsvps(e.id), userDoc(me.id)])
  // a ship's page may carry the maker's name in full: both spellings count
  const ships = new Set(fleetOf(doc).flatMap((s) => [s.slug, shipUrlSlug(s.slug)]))
  const plans = new Set(blueprintsOf(doc))
  const own = answers.find((a) => a.userId === me.id)
  const taken: Record<string, number> = {}
  for (const a of answers) if (a.status === 'yes' && a.slot) taken[a.slot] = (taken[a.slot] ?? 0) + 1
  const by = (s: string) => answers.filter((a) => a.status === s)
  const base = `/orgs/${org.slug}`
  const startIso = e.startsAt.toISOString()
  const live = e.startsAt.getTime() <= Date.now()
  return (
    <>
      <p>
        <Link href={`${base}/events`} className="org-back">
          ← {t('Événements')}
        </Link>
      </p>
      <section className={`org-event-head${e.cancelled ? ' is-cancelled' : ''}`}>
        <div className="org-event-main">
          <div className="chips">
            <span className="chip chip--green">{isEventKind(e.kind) ? t(EVENT_KIND_LABEL[e.kind]) : e.kind}</span>
            {e.creatorName ? <span className="chip">{t('Créé par {name}', { name: e.creatorName })}</span> : null}
            {e.cancelled ? <span className="chip chip--red">{t('Annulé')}</span> : null}
          </div>
          <h2 className="org-event-title">{e.title}</h2>
          {e.description ? <p className="org-prose">{e.description}</p> : null}
          <RsvpBox
            slug={org.slug}
            id={e.id}
            cancelled={e.cancelled}
            slots={e.slots}
            taken={taken}
            mine={own && isRsvp(own.status) ? { status: own.status, slot: own.slot } : null}
          />
        </div>
        <aside className="org-event-side">
          {!live && !e.cancelled ? (
            <>
              <p className="org-label">{t('Départ dans')}</p>
              <Countdown iso={startIso} />
            </>
          ) : null}
          <dl className="org-facts">
            <div>
              <dt>{t('Quand')}</dt>
              <dd>
                <When iso={startIso} />
                {e.endsAt ? (
                  <>
                    {' → '}
                    <When iso={e.endsAt.toISOString()} mode="time" />
                  </>
                ) : null}
              </dd>
            </div>
            {e.place ? (
              <div>
                <dt>{t('Rendez-vous')}</dt>
                <dd>
                  <GameChip link={e.place} />
                </dd>
              </div>
            ) : null}
            {e.gameEvent ? (
              <div>
                <dt>{t('Lié à')}</dt>
                <dd>
                  <Link href="/events">{t(e.gameEvent)}</Link>
                </dd>
              </div>
            ) : null}
          </dl>
        </aside>
      </section>

      <div className="org-split org-split--main">
        <div className="org-main">
          <section>
            <h3 className="org-h3">{t('Prérequis')}</h3>
            {e.requirements.length ? (
              <div className="panel org-table-wrap">
                <table className="org-table org-reqs">
                  <thead>
                    <tr>
                      <th>{t('Type')}</th>
                      <th>{t('Ce qu’il faut')}</th>
                      <th>{t('Toi')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {e.requirements.map((r, i) => {
                      const m = mine(r, ships, plans)
                      return (
                        <tr key={i}>
                          <td className={`org-mono ${TYPE_TONE[r.type] ?? ''}`}>{t(REQ_TYPE_LABEL[r.type])}</td>
                          <td>
                            {r.link ? (
                              <Link href={r.link.h} className="org-bp">
                                {r.link.i ? <img src={sized(r.link.i, 160)} alt="" loading="lazy" /> : null}
                                <b>{r.link.t}</b>
                              </Link>
                            ) : null}
                            {r.note ? (
                              <span className="org-dim">
                                {' '}
                                {r.link ? '· ' : ''}
                                {r.note}
                              </span>
                            ) : null}
                          </td>
                          <td>
                            {m === 'ok' ? (
                              <span className="chip chip--green">✓ {r.type === 'ship' ? t('Dans ta flotte') : t('Tu l’as')}</span>
                            ) : m === 'plan' ? (
                              <span className="chip chip--green">✓ {t('Tu as le plan')}</span>
                            ) : m === 'missing' ? (
                              <span className="chip chip--amber">{r.type === 'ship' ? t('Pas dans ta flotte') : t('Manquant')}</span>
                            ) : r.link ? (
                              <span className="chip org-chip-dashed">{t('À vérifier')}</span>
                            ) : null}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">{t('Aucun prérequis : viens comme tu es.')}</p>
            )}
          </section>

          {e.slots.length ? (
            <section>
              <h3 className="org-h3">{t('Postes')}</h3>
              <div className="org-slots">
                {e.slots.map((s) => {
                  const who = answers.filter((a) => a.status === 'yes' && a.slot === s.id)
                  return (
                    <div key={s.id} className="panel org-pad">
                      <div className="org-req-top">
                        <b>{s.name}</b>
                        <span className="org-mono org-dim">{s.size ? `${who.length} / ${s.size}` : who.length}</span>
                      </div>
                      {s.size ? (
                        <span className="org-bar">
                          <i style={{ width: `${Math.min(100, (who.length / s.size) * 100)}%` }} />
                        </span>
                      ) : null}
                      <p className="org-dim org-small">{who.length ? who.map((w) => w.name).join(', ') : t('Personne pour l’instant')}</p>
                    </div>
                  )
                })}
              </div>
            </section>
          ) : null}
        </div>

        <aside className="org-side">
          <section className="panel org-pad">
            <p className="org-label">{t('Réponses')}</p>
            <div className="org-tally">
              <div>
                <b>{by('yes').length}</b>
                <span>{t('Viennent')}</span>
              </div>
              <div>
                <b>{by('maybe').length}</b>
                <span>{t('Peut-être')}</span>
              </div>
              <div>
                <b>{by('no').length}</b>
                <span>{t('Non')}</span>
              </div>
            </div>
            {(['yes', 'maybe', 'no'] as const).map((s) =>
              by(s).length ? (
                <p key={s} className="org-small">
                  <span className="org-mono org-dim">{s === 'yes' ? t('Viennent') : s === 'maybe' ? t('Peut-être') : t('Non')} · </span>
                  {by(s)
                    .map((a) => a.name)
                    .join(', ')}
                </p>
              ) : null,
            )}
          </section>
          {can(member, 'events') ? (
            <section className="panel org-pad">
              <p className="org-label">{t('Gérer')}</p>
              <EventAdmin slug={org.slug} id={e.id} cancelled={e.cancelled} />
            </section>
          ) : null}
        </aside>
      </div>
    </>
  )
}
