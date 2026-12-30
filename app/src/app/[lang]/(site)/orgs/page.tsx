import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Link from '@/components/link'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageMeta } from '@/lib/seo'
import { accountsConfigured } from '@/lib/account/config'
import { myOrgs, viewer } from '@/lib/orgs/db'
import { DevBar, Gate, OrgLogo } from '@/components/orgs/org-shell'
import { nb } from '@/lib/ui'
import { JoinCode } from '@/components/orgs/join-code'
import { Icon } from '@/components/icon'
import { PageHead } from '@/components/page-head'
import '@/styles/orgs.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  await initLang()
  return {
    ...pageMeta({
      title: t('Organisations'),
      description: t('Crée ton organisation, invite tes joueurs, partage flottes et plans, organise des sorties et réunis ce dont l’orga a besoin.'),
      path: '/orgs',
    }),
    robots: { index: false, follow: false },
  }
}

export default async function OrgsPage() {
  await initLang()
  const head = (
    <PageHead eyebrow={t('Communauté')} title={t('Organisations')}>
      <p className="lead">
        {t('Ton orga sur la Citadelle : ses membres et leurs rangs, la flotte et les plans qu’ils partagent, ses sorties et ce dont elle a besoin.')}
      </p>
    </PageHead>
  )
  if (!accountsConfigured())
    return (
      <>
        {head}
        <p className="panel block muted">{t('Les comptes ouvrent bientôt. En attendant, tes données restent dans ce navigateur.')}</p>
      </>
    )
  const me = await viewer(await headers())
  if (!me)
    return (
      <>
        {head}
        <Gate />
      </>
    )
  const mine = await myOrgs(me.id)
  return (
    <>
      {head}
      <DevBar name={me.name} />
      <section className="org-block">
        <div className="org-section-head">
          <h2>{t('Mes organisations')}</h2>
        </div>
        {mine.length ? (
          <div className="org-cards">
            {mine.map((o) => (
              <Link key={o.id} href={`/orgs/${o.slug}`} className="org-card">
                <OrgLogo org={o} size="m" />
                <span>
                  <span className="org-kicker">[{o.tag}]</span>
                  <b>{o.name}</b>
                  <span className="org-mono org-dim">
                    {o.rankName} · {nb(o.members, 'membre', 'membres')}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="panel org-pad muted">
            {t('Tu n’es dans aucune organisation pour l’instant : crée la tienne, ou rejoins celle de tes amis avec leur lien d’invitation.')}
          </p>
        )}
        <div className="org-hub">
          <section className="panel org-pad">
            <h3>{t('Rejoindre une organisation')}</h3>
            <p className="muted org-small">{t('Une orga se rejoint sur invitation : demande un lien à un officier.')}</p>
            <JoinCode />
          </section>
          <section className="panel org-pad">
            <h3>{t('Fonder la tienne')}</h3>
            <ul className="org-tips">
              <li>
                <Icon name="i-check" size={14} /> {t('Des rangs et des droits sur mesure, du fondateur à la recrue.')}
              </li>
              <li>
                <Icon name="i-check" size={14} /> {t('La flotte et les plans que les membres partagent, réunis.')}
              </li>
              <li>
                <Icon name="i-check" size={14} /> {t('Des sorties avec postes et prérequis, des demandes de ressources suivies.')}
              </li>
            </ul>
            <Link className="btn org-self-start" href="/orgs/new">
              + {t('Créer une organisation')}
            </Link>
          </section>
        </div>
      </section>
    </>
  )
}
