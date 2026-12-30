import { JumpPointList } from '@/components/jump-point-list'
import { PageHead } from '@/components/page-head'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { jumpPoint } from '@/lib/data'
import { staticMeta } from '@/lib/static-meta'
import '@/styles/page-jump-point.css'

export const revalidate = 10800

export const generateMetadata = staticMeta(() => ({
  title: t('Jump Point : tous les numéros du magazine de SC et leur sommaire'),
  description: t(
    'Retrouve dans quel numéro de Jump Point un vaisseau, un système ou un récit est raconté : date, sommaire et annonce officielle de chaque numéro depuis 2012.',
  ),
  path: '/jump-point',
}))

export default async function JumpPointPage() {
  await initLang()
  return (
    <>
      <PageHead eyebrow={t('Le magazine du studio')} title="Jump Point">
        <p>{t('Cherche un vaisseau, un système ou un récit : tu sauras dans quel numéro il est raconté.')}</p>
      </PageHead>
      <JumpPointList issues={jumpPoint()} />
      <p className="muted jp-foot">
        {t('Le magazine est réservé aux abonnés du site officiel. Ici, tu trouves seulement les sommaires et les liens vers les annonces.')}
      </p>
    </>
  )
}
