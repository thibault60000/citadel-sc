import type { Metadata } from 'next'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageOrg } from '@/lib/orgs/page'
import { sharedDocs } from '@/lib/orgs/db'
import { pool } from '@/lib/orgs/shared'
import { career, shipSize } from '@/lib/ui'
import { KIND_LABEL as CRAFT_KIND } from '@/components/crafting'
import { FleetBrowser } from '@/components/orgs/fleet-browser'
import { ShareToggles } from '@/components/orgs/members-admin'
import Link from '@/components/link'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  await initLang()
  const { org } = await pageOrg((await params).slug)
  return { title: org ? `${t('Flotte et plans')} · ${org.name}` : t('Organisation'), robots: { index: false, follow: false } }
}

export default async function OrgFleet({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ v?: string }> }) {
  await initLang()
  const { me, org, member } = await pageOrg((await params).slug)
  if (!me || !org || !member) return null
  const shared = pool(await sharedDocs(org.id))
  const silent = shared.members.filter((m) => !m.synced).length
  return (
    <>
      <div className="org-section-head">
        <div>
          <h2 className="org-h1">{t('Ce que l’orga peut sortir')}</h2>
          <p className="muted">{t('Les vaisseaux et les plans que les membres ont choisi de partager. Chacun garde la main sur ce qu’il montre.')}</p>
        </div>
        <div className="panel org-pad org-share-box">
          <ShareToggles slug={org.slug} fleet={member.shareFleet} blueprints={member.shareBlueprints} />
          <p className="muted org-small">
            {t('Ta part vient de')} <Link href="/fleet">{t('Ma flotte')}</Link> {t('et de')} <Link href="/crafting">{t('tes plans')}</Link>.
          </p>
        </div>
      </div>
      {silent ? (
        <p className="org-flag">
          {t('{n} membres partagent mais n’ont encore rien envoyé : leur flotte arrive quand ils ouvrent le site connectés.', { n: silent })}
        </p>
      ) : null}
      <FleetBrowser
        start={(await searchParams).v === 'plans' ? 'blueprints' : 'ships'}
        members={shared.members.filter((m) => m.ships || m.blueprints).map((m) => m.name)}
        ships={shared.ships.map((s) => ({
          slug: s.slug,
          href: s.href,
          name: s.name,
          maker: s.maker,
          career: s.career,
          careerLabel: career(s.career),
          size: s.size,
          sizeLabel: shipSize(s.size),
          image: s.image,
          concept: s.concept,
          owners: s.owners,
          count: s.count,
        }))}
        blueprints={shared.blueprints.map((b) => ({ ...b, kindLabel: t(CRAFT_KIND[b.kind as keyof typeof CRAFT_KIND] ?? b.kind) }))}
      />
    </>
  )
}
