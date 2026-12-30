import type { Metadata } from 'next'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageOrg } from '@/lib/orgs/page'
import { can } from '@/lib/orgs/db'
import { gameEventNames } from '@/lib/orgs/game-events'
import { EventForm } from '@/components/orgs/event-form'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  await initLang()
  return { title: t('Nouvel événement'), robots: { index: false, follow: false } }
}

export default async function NewOrgEvent({ params }: { params: Promise<{ slug: string }> }) {
  await initLang()
  const { me, org, member } = await pageOrg((await params).slug)
  if (!me || !org || !member) return null
  if (!can(member, 'events')) return <p className="panel org-pad muted">{t('Ton rang ne permet pas de faire ça.')}</p>
  return (
    <>
      <h2 className="org-h1">{t('Nouvel événement')}</h2>
      <div className="panel org-pad">
        <EventForm slug={org.slug} gameEvents={gameEventNames()} />
      </div>
    </>
  )
}
