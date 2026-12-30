'use client'

import { useMemo, useState } from 'react'
import { useT } from '@/i18n/client'
import { expandRuns, type PlanGridFile } from '@/lib/plans/plans'
import type { Marker, ZoneGrid } from '@/lib/contested/style'
import { Zone3D } from './zone-3d'
import '@/styles/plan-viewer.css'

// a place's plans in 3D, the same view as the contested zones, one tab per plan
// names and markers arrive already in the visitor's language
export interface PlanData {
  id: string
  name: string
  kicker: string
  blurb: string
  source: { label: string; url?: string }
  grid: PlanGridFile
  markers: Marker[]
}

export function PlanViewer({ plans }: { plans: PlanData[] }) {
  const t = useT()
  const [on, setOn] = useState(plans[0].id)
  const plan = plans.find((p) => p.id === on) ?? plans[0]
  // the floor comes as runs: back to cells, once per plan
  const grid: ZoneGrid = useMemo(() => ({ ...plan.grid, floor: expandRuns(plan.grid.runs) }), [plan])
  return (
    <div className="plan">
      {plans.length > 1 ? (
        <div className="plan-tabs chips" role="tablist" aria-label={t('Plans')}>
          {plans.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={p.id === plan.id}
              className={`chip${p.id === plan.id ? ' chip--cyan' : ''}`}
              onClick={() => setOn(p.id)}
            >
              {p.name}
            </button>
          ))}
        </div>
      ) : null}
      <div className="plan-head">
        <h3>
          {plan.name} <small>{plan.kicker}</small>
        </h3>
        <p>{plan.blurb}</p>
      </div>
      <Zone3D
        key={plan.id}
        grid={grid}
        levels={[]}
        markers={plan.markers}
        label={t('Plan 3D : {name}. Glisser pour tourner, molette pour zoomer', { name: plan.name })}
      />
      <p className="plan-source">
        {plan.source.url ? (
          <a href={plan.source.url} target="_blank" rel="noopener noreferrer">
            {plan.source.label}
          </a>
        ) : (
          plan.source.label
        )}
        {' · '}
        {t('Redessiné par La Citadelle : les pièces sont déduites de l’image, à vérifier sur place.')}
      </p>
    </div>
  )
}
