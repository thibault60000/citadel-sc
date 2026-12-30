import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { db } from '@/lib/account/server'
import { viewer, type OrgRow } from '@/lib/orgs/db'
import { line } from '@/lib/orgs/model'
import { Gate, OrgLogo } from '@/components/orgs/org-shell'
import { JoinButton } from '@/components/orgs/join-button'
import Link from '@/components/link'
import { nb } from '@/lib/ui'
import { PageHead } from '@/components/page-head'
import '@/styles/orgs.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  await initLang()
  return { title: t('Invitation'), robots: { index: false, follow: false } }
}

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  await initLang()
  const code = line((await params).code, 20).toUpperCase()
  const me = await viewer(await headers())
  if (!me)
    return (
      <>
        <PageHead eyebrow={t('Invitation')} title={t('Rejoindre une organisation')} />
        <Gate />
      </>
    )
  const { rows } = await db().query<Pick<OrgRow, 'slug' | 'name' | 'tag' | 'description' | 'logoV'> & { members: number; member: boolean }>(
    `select o.slug, o.name, o.tag, o.description, case when o.logo is null then 0 else o.logo_v end as "logoV",
       (select count(*)::int from org_member m where m.org_id = o.id) as members,
       exists(select 1 from org_member m where m.org_id = o.id and m.user_id = $2) as member
     from org_invite i join org o on o.id = i.org_id
     where i.code = $1 and (i.expires_at is null or i.expires_at > now()) and (i.max_uses is null or i.uses < i.max_uses)`,
    [code, me.id],
  )
  const org = rows[0]
  return (
    <>
      <PageHead eyebrow={t('Invitation')} title={org ? org.name : t('Lien expiré')} />
      {org ? (
        <div className="panel org-pad org-narrow org-join">
          <OrgLogo org={org} size="l" />
          <div>
            <p className="org-kicker">
              [{org.tag}] · {nb(org.members, 'membre', 'membres')}
            </p>
            {org.description ? <p className="org-prose">{org.description}</p> : null}
            {org.member ? (
              <Link className="btn" href={`/orgs/${org.slug}`}>
                {t('Tu en fais déjà partie : y aller')}
              </Link>
            ) : (
              <>
                <p className="muted org-small">
                  {t('En rejoignant, ta flotte et tes plans sont partagés avec l’orga. Tu peux l’arrêter à tout moment depuis la page des membres.')}
                </p>
                <JoinButton code={code} />
              </>
            )}
          </div>
        </div>
      ) : (
        <p className="panel org-pad muted">{t('Ce lien d’invitation n’est plus valable. Demande-en un nouveau à ton organisation.')}</p>
      )}
    </>
  )
}
