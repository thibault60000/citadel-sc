import type { Metadata } from 'next'
import { AccountPanel } from '@/components/account-panel'
import { MyOrgs } from '@/components/orgs/my-orgs'
import Link from '@/components/link'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { accountsConfigured } from '@/lib/account/config'
import { pageMeta } from '@/lib/seo'
import { PageHead } from '@/components/page-head'

export async function generateMetadata(): Promise<Metadata> {
  await initLang()
  return {
    ...pageMeta({
      title: t('Mon compte'),
      description: t('Garde ta flotte, tes chaînes CCU, ton suivi Wikelo, tes minuteurs, tes raffinages et tes préférences sur tous tes appareils.'),
      path: '/account',
    }),
    robots: { index: false, follow: false },
  }
}

export default async function AccountPage() {
  await initLang()
  const on = accountsConfigured()
  return (
    <>
      <PageHead eyebrow={t('Compte')} title={t('Mon compte')} />
      {on ? (
        <>
          <AccountPanel />
          <section className="panel block account-orgs">
            <h2>{t('Mes organisations')}</h2>
            <MyOrgs />
            <p className="muted">
              <Link href="/orgs">{t('Toutes les organisations')} →</Link>
            </p>
          </section>
        </>
      ) : (
        <p className="panel block muted">{t('Les comptes ouvrent bientôt. En attendant, tes données restent dans ce navigateur.')}</p>
      )}
    </>
  )
}
