'use client'

import type { MapSystem } from '@/lib/cart/types'
import { nb } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { G } from '../sketch-parts'
import type { RouteStop } from './types'

export function SystemTabs({ involved, stops, sys, onPick }: { involved: MapSystem[]; stops: RouteStop[]; sys: MapSystem; onPick: (name: string) => void }) {
  const t = useT()
  return (
    <div className="rmap-tabs" role="tablist" aria-label={t('Systèmes de l’itinéraire')}>
      {involved.map((s) => {
        const n = stops.filter((x) => x.pos.system === s.name).length
        return (
          <button
            key={s.name}
            type="button"
            role="tab"
            aria-selected={s.name === sys.name}
            className={s.name === sys.name ? 'is-on' : ''}
            style={{ '--c': s.color }}
            onClick={() => onPick(s.name)}
          >
            <span className="rmap-tab-dot" aria-hidden="true" />
            <b>{s.name}</b>
            <span>{n ? nb(n, 'arrêt') : t('départ')}</span>
          </button>
        )
      })}
    </div>
  )
}

export function Legend({
  gates,
  shops,
  setShops,
  fuel,
  setFuel,
}: {
  gates: boolean
  shops: boolean
  setShops: (on: boolean) => void
  fuel: boolean
  setFuel: (on: boolean) => void
}) {
  const t = useT()
  return (
    <div className="rmap-legend">
      <span className="rmap-key">
        <i className="rmap-key-stop">1</i> {t('Étape')}
      </span>
      <span className="rmap-key">
        <i className="rmap-key-dot is-city" /> {t('Ville')}
      </span>
      <span className="rmap-key">
        <i className="rmap-key-dot is-station" /> {t('Station')}
      </span>
      <span className="rmap-key">
        <i className="rmap-key-dot is-outpost" /> {t('Avant-poste')}
      </span>
      {gates ? (
        <span className="rmap-key">
          <i className="rmap-key-gate" /> {t('Saut')}
        </span>
      ) : null}
      <span className="rmap-toggles">
        <button type="button" className={`rmap-toggle is-cart${shops ? ' is-on' : ''}`} aria-pressed={shops} onClick={() => setShops(!shops)}>
          <G name="cart" size={14} /> {t('Autres boutiques du panier')}
        </button>
        <button type="button" className={`rmap-toggle is-fuel${fuel ? ' is-on' : ''}`} aria-pressed={fuel} onClick={() => setFuel(!fuel)}>
          <G name="fuel" size={14} /> {t('Carburant')}
        </button>
      </span>
    </div>
  )
}
