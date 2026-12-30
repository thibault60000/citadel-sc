import type { Metadata } from 'next'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageOrg } from '@/lib/orgs/page'
import { can } from '@/lib/orgs/db'
import { ImageField, OrgForm } from '@/components/orgs/org-form'
import { Icon } from '@/components/icon'
import Link from '@/components/link'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  await initLang()
  const { org } = await pageOrg((await params).slug)
  return { title: org ? `${t('Réglages')} · ${org.name}` : t('Organisation'), robots: { index: false, follow: false } }
}

export default async function OrgSettings({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ created?: string }> }) {
  await initLang()
  const { me, org, member } = await pageOrg((await params).slug)
  if (!me || !org || !member) return null
  if (!can(member, 'edit')) return <p className="panel org-pad muted">{t('Ton rang ne permet pas de modifier l’organisation.')}</p>
  const created = (await searchParams).created === '1'
  return (
    <>
      {created ? (
        <div className="panel org-pad org-created">
          <p className="org-ok">
            <Icon name="i-check" size={16} /> {t('Ton organisation est prête.')}
          </p>
          <ol className="org-steps-line">
            <li>{t('1. Identité')} ✓</li>
            <li aria-current="step">{t('2. Logo et bannière')}</li>
            <li>
              <Link href={`/orgs/${org.slug}/members#invite`}>{t('3. Inviter tes joueurs')} →</Link>
            </li>
          </ol>
        </div>
      ) : null}
      <div className="org-split org-split--main">
        <div className="org-main">
          <h2 className="org-h1">{t('Réglages')}</h2>
          <OrgForm
            slug={org.slug}
            initial={{ name: org.name, tag: org.tag, description: org.description, website: org.website ?? '', discord: org.discord ?? '' }}
          />
        </div>
        <aside className="org-side">
          <section className="panel org-pad">
            <p className="org-label">{t('Logo')}</p>
            <ImageField slug={org.slug} kind="logo" version={org.logoV} />
          </section>
          <section className="panel org-pad">
            <p className="org-label">{t('Bannière')}</p>
            <ImageField slug={org.slug} kind="banner" version={org.bannerV} />
          </section>
        </aside>
      </div>
    </>
  )
}
