'use client'

import type { FleetCatalog } from '@/lib/fleet/catalog'
import { useHydrated } from '@/lib/local-store'
import { useT } from '@/i18n/client'
import { Loader } from './loader'
import { WikeloTracker } from './wikelo-tracker'
import '@/styles/fleet-page.css'

// « Inventaire Wikelo », the tracker of followed contracts; everything stays in this browser
export function WikeloInventory({ cat }: { cat: FleetCatalog }) {
  const t = useT()
  const ready = useHydrated()
  if (!ready)
    return (
      <div className="flt-loading" aria-busy="true">
        <Loader size="lg" label={t('Ouverture de l’inventaire…')} />
      </div>
    )
  return (
    <div className="wk-flat">
      <WikeloTracker cat={cat} />
    </div>
  )
}
