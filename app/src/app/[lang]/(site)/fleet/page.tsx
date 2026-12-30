import { TelemetryCta } from '@/components/telemetry-cta'
import Link from '@/components/link'
import { FleetPage } from '@/components/fleet-page'
import { fleetCatalog } from '@/lib/fleet/catalog'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Ma flotte : tes vaisseaux, leur configuration et leur valeur — Star Citizen'),
  description: t('Ta flotte Star Citizen en un coup d’œil : tes vaisseaux avec leur configuration, la soute et la valeur totales, et le partage par lien.'),
  path: '/fleet',
}))

export default async function FleetRoute() {
  await initLang()
  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Mon hangar')} title={t('Ma flotte')}>
        <p className="keep">
          <Link href="/fleet/chart" className="btn">
            {t('Voir mon Armada')} →
          </Link>
        </p>
      </PageHead>
      <FleetPage cat={fleetCatalog({ concepts: true })} />
      <TelemetryCta from="fleet" compact title={t('Tes vaisseaux en direct, pendant que tu joues')} />
    </>
  )
}
