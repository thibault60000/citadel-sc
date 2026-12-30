import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { viewer } from '@/lib/orgs/db'
import { Gate } from '@/components/orgs/org-shell'
import { OrgForm } from '@/components/orgs/org-form'
import Link from '@/components/link'
import { Icon } from '@/components/icon'
import { PageHead } from '@/components/page-head'
import '@/styles/orgs.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  await initLang()
  return { title: t('Créer une organisation'), robots: { index: false, follow: false } }
}

export default async function NewOrgPage() {
  await initLang()
  const me = await viewer(await headers())
  return (
    <>
      <PageHead eyebrow={<Link href="/orgs">{t('Organisations')}</Link>} title={t('Créer une organisation')}>
        <p className="lead">{t('Tu en deviens le fondateur. Trois minutes suffisent : l’identité, le logo et la bannière, puis les invitations.')}</p>
      </PageHead>
      {me ? (
        <>
          <ol className="org-steps-line">
            <li aria-current="step">{t('1. Identité')}</li>
            <li>{t('2. Logo et bannière')}</li>
            <li>{t('3. Inviter tes joueurs')}</li>
          </ol>
          <div className="panel org-pad">
            <OrgForm
              tips={
                <ul className="org-tips">
                  <li>
                    <Icon name="i-check" size={14} /> {t('Le même nom et le même tag qu’en jeu : tes joueurs s’y retrouvent.')}
                  </li>
                  <li>
                    <Icon name="i-check" size={14} /> {t('Tout se change plus tard dans les réglages, sauf l’adresse de la page.')}
                  </li>
                  <li>
                    <Icon name="i-check" size={14} /> {t('L’organisation reste privée : seuls ses membres la voient.')}
                  </li>
                </ul>
              }
            />
          </div>
        </>
      ) : (
        <Gate />
      )}
    </>
  )
}
