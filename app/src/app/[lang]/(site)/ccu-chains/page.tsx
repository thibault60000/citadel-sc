import { CcuPage } from '@/components/ccu-chains'
import { fleetCatalog } from '@/lib/fleet/catalog'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Chaînes CCU : tes upgrades de vaisseau étape par étape — Star Citizen'),
  description: t(
    'Planifie tes chaînes d’upgrades CCU : le prix de chaque étape, l’écart de valeur entre deux vaisseaux, l’économie des Warbond et la suite à viser selon les promos du moment.',
  ),
  path: '/ccu-chains',
}))

export default async function CcuRoute() {
  await initLang()
  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Vaisseaux')} title={t('CCU')} />
      <CcuPage cat={fleetCatalog({ concepts: true })} />
    </>
  )
}
