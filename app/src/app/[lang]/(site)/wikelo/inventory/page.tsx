import Link from '@/components/link'
import { WikeloInventory } from '@/components/wikelo-inventory'
import { fleetCatalog } from '@/lib/fleet/catalog'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { staticMeta } from '@/lib/static-meta'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Inventaire Wikelo : ce que tu as déjà, ce qu’il reste à rapporter — Star Citizen'),
  description: t('Suis les contrats de Wikelo que tu vises : la liste de ce qu’il faut rapporter, ce que tu as déjà et la progression, objet par objet.'),
  path: '/wikelo/inventory',
}))

export default async function WikeloInventoryRoute() {
  await initLang()
  return (
    <>
      <WidePage />
      <Link className="back" href="/wikelo">
        ← {t('Les échanges de Wikelo')}
      </Link>
      <PageHead eyebrow="Banu · Wikelo Emporium" amber title={t('Inventaire Wikelo')} />
      <WikeloInventory cat={fleetCatalog()} />
    </>
  )
}
