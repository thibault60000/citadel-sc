'use client'

import { useState } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { useT } from '@/i18n/client'
import type { ArmadaShip, Entry, ShipMedia } from '@/lib/armada/entries'
import type { Scene, SceneShip } from '@/lib/armada/model'
import { Hint } from './controls'
import { PicturePane } from './picture-pane'
import { ShipsPane } from './ships-pane'
import { ViewPane } from './view-pane'

export interface PanelProps {
  scene: Scene
  patch: (p: Partial<Scene>, tag?: string) => void
  entries: Entry[]
  hidden: { id: string; name: string }[]
  missing: { id: string; name: string }[]
  media: Map<string, ShipMedia>
  selected: string[]
  select: (ids: string[]) => void
  patchShips: (ids: string[], p: Partial<SceneShip>) => void
  setPaint: (e: Entry, paint: string | null) => void
  tidy: () => void
  // « téléchargement 40 % », « rendu… », a failure, or null when done or none
  paintNote: (e: Entry) => string | null
  paintFailed: (e: Entry) => boolean
  // a ship's paints were opened, so its model is fetched ahead
  warm: (model: string) => void
  // ships that can go on a scene, this scene's ships outside the fleet, and how to add or remove one
  catalog: ArmadaShip[]
  extraIds: Set<string>
  addExtra: (slug: string) => void
  removeExtra: (ids: string[]) => void
  fleetSize: number
  // nothing on the scene yet, so the panel opens on the ships
  empty: boolean
  // phones get the essential settings only (side, captions, format, background, title)
  simple?: boolean
}

type Tab = 'ships' | 'view' | 'picture'

export function ArmadaPanel(p: PanelProps) {
  const t = useT()
  const [tab, setTab] = useState<Tab>(p.empty ? 'ships' : 'view')
  const count = p.entries.reduce((n, e) => n + e.count, 0)
  const tabs: { id: Tab; label: string; icon: IconName; badge?: number }[] = [
    { id: 'ships', label: t('Vaisseaux'), icon: 'i-ship', badge: count },
    { id: 'view', label: t('Vue'), icon: 'i-eye' },
    { id: 'picture', label: t('Image'), icon: 'i-layout' },
  ]
  return (
    <aside className="arm-panel" aria-label={t('Réglages de la scène')}>
      <div className="arm-tabs" role="tablist" aria-label={t('Réglages de la scène')}>
        {tabs.map((x) => (
          <button
            key={x.id}
            id={`arm-tab-${x.id}`}
            type="button"
            role="tab"
            aria-selected={tab === x.id}
            aria-controls={`arm-pane-${x.id}`}
            className={tab === x.id ? 'is-on' : ''}
            onClick={() => setTab(x.id)}
          >
            <Icon name={x.icon} size={15} />
            <span>{x.label}</span>
            {x.badge ? <em>{x.badge}</em> : null}
          </button>
        ))}
      </div>
      <div className="arm-pane" id={`arm-pane-${tab}`} role="tabpanel" aria-labelledby={`arm-tab-${tab}`}>
        {tab === 'ships' ? <ShipsPane p={p} /> : tab === 'view' ? <ViewPane p={p} /> : <PicturePane p={p} />}
        {p.simple && tab !== 'ships' ? <Hint>{t('Échelle, disposition, textes libres, cadres et alignements : sur un écran plus large.')}</Hint> : null}
      </div>
    </aside>
  )
}
