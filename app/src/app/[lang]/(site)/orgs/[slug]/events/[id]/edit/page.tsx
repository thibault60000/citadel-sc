import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageOrg } from '@/lib/orgs/page'
import { can, eventById } from '@/lib/orgs/db'
import { gameEventNames } from '@/lib/orgs/game-events'
import { isEventKind } from '@/lib/orgs/model'
import { EventForm } from '@/components/orgs/event-form'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  await initLang()
  return { title: t('Modifier l’événement'), robots: { index: false, follow: false } }
}

export default async function EditOrgEvent({ params }: { params: Promise<{ slug: string; id: string }> }) {
  await initLang()
  const p = await params
  const { me, org, member } = await pageOrg(p.slug)
  if (!me || !org || !member) return null
  if (!can(member, 'events')) return <p className="panel org-pad muted">{t('Ton rang ne permet pas de faire ça.')}</p>
  const e = await eventById(org.id, p.id)
  if (!e) notFound()
  const names = gameEventNames()
  return (
    <>
      <h2 className="org-h1">{t('Modifier l’événement')}</h2>
      <div className="panel org-pad">
        <EventForm
          slug={org.slug}
          gameEvents={e.gameEvent && !names.includes(e.gameEvent) ? [e.gameEvent, ...names] : names}
          initial={{
            id: e.id,
            title: e.title,
            kind: isEventKind(e.kind) ? e.kind : 'autre',
            startsAt: e.startsAt.toISOString(),
            endsAt: e.endsAt?.toISOString() ?? null,
            description: e.description,
            place: e.place,
            gameEvent: e.gameEvent,
            requirements: e.requirements,
            slots: e.slots,
          }}
        />
      </div>
    </>
  )
}
