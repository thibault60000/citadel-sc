import { CargoPlanner } from '@/components/cargo-plan'
import { MoreLink } from '@/components/link'
import { shipCargo, shipImage, ships } from '@/lib/data'
import { holdCrateSizes } from '@/lib/ships/cargo'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Gestionnaire de cargaison SC : ranger tes caisses en soute'),
  description: t(
    'Prépare ton chargement : ajoute tes livraisons et leurs caisses, vois-les rangées dans la soute de ton vaisseau en 3D, suis ce qui est chargé et livré.',
  ),
  path: '/cargo',
}))

// when the visitor has not picked a ship
const FALLBACK = 'drak-cutlass-black'

export default async function CargoPlanPage() {
  await initLang()
  const haulers = ships()
    .filter((s) => (s.kind === 'ship' || s.kind === 'ground') && s.hold?.length)
    .map((s) => ({
      slug: s.slug,
      name: s.name,
      maker: s.manufacturer,
      image: shipImage(s),
      scu: s.cargo ?? 0,
      hold: s.hold!,
      sizes: holdCrateSizes(s.hold!, shipCargo(s.slug)),
    }))
    .filter((s) => s.sizes.length)
    .sort((a, b) => a.name.localeCompare(b.name))
  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Soute · logistique')} title={t('Gestionnaire de cargaison')}>
        <p className="more-links">
          <MoreLink href="/routes">{t('Routes commerciales')}</MoreLink>
          <MoreLink href="/trade">{t('Marchandises')}</MoreLink>
        </p>
      </PageHead>
      <CargoPlanner ships={haulers} fallback={FALLBACK} />
    </>
  )
}
