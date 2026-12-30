import type { Metadata } from 'next'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageOrg } from '@/lib/orgs/page'
import { can, invites, members, ranks, sharedDocs } from '@/lib/orgs/db'
import { PERMS } from '@/lib/orgs/model'
import { pool } from '@/lib/orgs/shared'
import { SITE_URL } from '@/lib/seo'
import { InviteBox, LeaveBox, MemberControls, RanksEditor, ShareToggles } from '@/components/orgs/members-admin'
import { When } from '@/components/orgs/org-ui'
import { nb } from '@/lib/ui'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  await initLang()
  const { org } = await pageOrg((await params).slug)
  return { title: org ? `${t('Membres et rangs')} · ${org.name}` : t('Organisation'), robots: { index: false, follow: false } }
}

export default async function OrgMembers({ params }: { params: Promise<{ slug: string }> }) {
  await initLang()
  const { me, org, member } = await pageOrg((await params).slug)
  if (!me || !org || !member) return null
  const [people, rankList, docs, links] = await Promise.all([
    members(org.id),
    ranks(org.id),
    sharedDocs(org.id),
    can(member, 'invite') ? invites(org.id) : Promise.resolve([]),
  ])
  const shared = pool(docs)
  const stats = new Map(shared.members.map((m) => [m.userId, m]))
  const founder = member.rank.founder
  const myPos = member.rank.position
  const myPerms = founder ? [...PERMS] : member.rank.perms
  // ranks below the member's own, never the founder's
  const assignable = rankList.filter((r) => !r.founder && (founder || r.position > myPos)).map((r) => ({ id: r.id, name: r.name }))
  const origin = process.env.NODE_ENV === 'production' ? SITE_URL : (process.env.BETTER_AUTH_URL ?? SITE_URL)
  return (
    <>
      <div className="org-section-head">
        <h2 className="org-h1">{t('Membres et rangs')}</h2>
      </div>
      <div className="org-split org-split--main">
        <div className="org-main">
          <section>
            <h3 className="org-h3">{nb(people.length, 'membre', 'membres')}</h3>
            <div className="panel org-table-wrap">
              <table className="org-table">
                <thead>
                  <tr>
                    <th>{t('Joueur')}</th>
                    <th>{t('Rang')}</th>
                    <th className="org-num">{t('Vaisseaux')}</th>
                    <th className="org-num">{t('Plans')}</th>
                    <th>{t('Depuis')}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {people.map((p) => {
                    const s = stats.get(p.userId)
                    const self = p.userId === me.id
                    const below = !p.founder && (founder || p.position > myPos)
                    const canRank = !self && below && can(member, 'ranks') && assignable.length > 0
                    const canKick = !self && below && can(member, 'kick')
                    return (
                      <tr key={p.userId}>
                        <td>
                          <b>{p.name}</b>
                          {self ? <span className="org-dim"> · {t('toi')}</span> : null}
                        </td>
                        <td className={p.founder ? 'org-mono org-tone-yellow' : 'org-mono'}>{p.rankName}</td>
                        <td className="org-num org-mono">{p.shareFleet ? (s?.ships ?? 0) : <span className="org-dim">—</span>}</td>
                        <td className="org-num org-mono">{p.shareBlueprints ? (s?.blueprints ?? 0) : <span className="org-dim">—</span>}</td>
                        <td className="org-mono org-dim">
                          <When iso={p.joinedAt.toISOString()} mode="date" />
                        </td>
                        <td>
                          {canRank || canKick ? (
                            <MemberControls
                              slug={org.slug}
                              userId={p.userId}
                              name={p.name}
                              rankId={p.rankId}
                              ranks={canRank ? assignable : []}
                              canRank={canRank}
                              canKick={canKick}
                            />
                          ) : null}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <p className="muted org-small">{t('« — » : ce membre ne partage pas cette partie. Le fondateur ne peut pas être exclu.')}</p>
          </section>
          {can(member, 'ranks') ? (
            <RanksEditor slug={org.slug} ranks={rankList} myPosition={myPos} founder={founder} myPerms={myPerms} />
          ) : (
            <section>
              <h3 className="org-h3">{t('Rangs')}</h3>
              <ul className="panel org-pad org-people">
                {rankList.map((r) => (
                  <li key={r.id}>
                    <b>{r.name}</b>
                    <span className="org-mono org-dim">{nb(r.count, 'membre', 'membres')}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="org-side">
          {can(member, 'invite') ? (
            <InviteBox slug={org.slug} origin={origin} invites={links.map((i) => ({ ...i, expiresAt: i.expiresAt ? i.expiresAt.toISOString() : null }))} />
          ) : null}
          <section className="panel org-pad">
            <p className="org-label">{t('Ce que tu partages')}</p>
            <ShareToggles slug={org.slug} fleet={member.shareFleet} blueprints={member.shareBlueprints} />
          </section>
          <LeaveBox
            slug={org.slug}
            founder={founder}
            orgName={org.name}
            others={people.filter((p) => p.userId !== me.id).map((p) => ({ userId: p.userId, name: p.name }))}
          />
        </aside>
      </div>
    </>
  )
}
