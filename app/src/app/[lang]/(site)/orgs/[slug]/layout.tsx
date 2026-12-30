import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { siteName } from '@/i18n/config'
import { db } from '@/lib/account/server'
import { pageOrg } from '@/lib/orgs/page'
import { can, myOrgs } from '@/lib/orgs/db'
import Link from '@/components/link'
import { Icon } from '@/components/icon'
import { DevBar, Gate, logoUrl, OrgBanner } from '@/components/orgs/org-shell'
import { OrgHeroFrame, OrgNav, OrgSwitcher } from '@/components/orgs/org-app'
import { PageHead } from '@/components/page-head'
import '@/styles/orgs.css'
import '@/styles/org-app.css'

// members only; its own bar over the site, like the games
export default async function OrgLayout({ children, params }: { children: ReactNode; params: Promise<{ slug: string }> }) {
  const lang = await initLang()
  const { slug } = await params
  const { me, org, member } = await pageOrg(slug)
  if (!me)
    return (
      <>
        <PageHead eyebrow={t('Organisations')} title={t('Organisation')} />
        <Gate />
      </>
    )
  // to outsiders an organisation does not exist
  if (!org || !member) notFound()
  const [{ rows }, mine] = await Promise.all([
    db().query<{ members: number; events: number; requests: number }>(
      `select (select count(*)::int from org_member where org_id = $1) as members,
         (select count(*)::int from org_event where org_id = $1 and not cancelled and coalesce(ends_at, starts_at + interval '3 hours') >= now()) as events,
         (select count(*)::int from org_request where org_id = $1 and status = 'open') as requests`,
      [org.id],
    ),
    myOrgs(me.id),
  ])
  const site = siteName(lang)
  const back = t('Revenir à {site}', { site })
  const switchOrg = (o: { slug: string; name: string; tag: string; logoV: number }, rank: string) => ({
    slug: o.slug,
    name: o.name,
    tag: o.tag,
    logo: logoUrl(o),
    rank,
  })
  return (
    <div className="oa">
      <header className="oa-top">
        <Link href="/" className="oa-home" title={back} aria-label={back}>
          <Icon name="i-chevron" size={14} />
          <span>{back}</span>
        </Link>
        <OrgSwitcher current={switchOrg(org, member.rank.name)} orgs={mine.map((o) => switchOrg(o, o.rankName))} />
        <p className="oa-me">
          <Icon name="i-user" size={15} />
          <span>
            <b>{me.name}</b>
            <small>{member.rank.name}</small>
          </span>
        </p>
      </header>
      <div className="oa-frame">
        <OrgNav
          slug={org.slug}
          settings={can(member, 'edit')}
          counts={rows[0]}
          shortcuts={{ event: can(member, 'events'), request: can(member, 'requests'), invite: can(member, 'invite') }}
        />
        <div className="oa-main">
          <DevBar name={me.name} />
          <OrgHeroFrame slug={org.slug}>
            <OrgBanner org={org} />
          </OrgHeroFrame>
          <div className="org-body">{children}</div>
        </div>
      </div>
    </div>
  )
}
