import type { ReactNode } from 'react'
import { tierOf } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import { SpotTile } from './linked'

// places to sell, buy or refine, best first and marked, coloured by standing
// (blue the best, amber the middle, red the worst) with the gap to the best

interface RankedSpot {
  key: string
  href: string | null
  name: ReactNode
  sub: ReactNode
  value: number
  // e.g. « 12 400 aUEC / SCU »
  show: string
  // under the price (an age, a note)
  extra?: ReactNode
  // a button beside the tile (price history), kept out of the tile's link
  action?: ReactNode
}

export function RankedSpots({
  rows,
  better,
  best,
  limit = 12,
  gapUnit = '%',
}: {
  rows: RankedSpot[]
  better: 'high' | 'low'
  // the first one's badge, « Meilleur prix »
  best: string
  limit?: number
  // '%': the gap to the best in percent of it; 'pt': in points (a refinery bonus is already in percent)
  gapUnit?: '%' | 'pt'
}) {
  const sorted = [...rows].sort((a, b) => (better === 'high' ? b.value - a.value : a.value - b.value)).slice(0, limit)
  if (!sorted.length) return null
  const sign = better === 'high' ? 1 : -1
  const vals = sorted.map((r) => r.value * sign)
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  const top = sorted[0].value
  const gap = (v: number) => {
    if (v === top) return null
    if (gapUnit === 'pt') return t('{n} pt de moins', { n: Math.round(Math.abs(top - v) * 10) / 10 })
    if (!top) return null
    const p = Math.round((Math.abs(v - top) / Math.abs(top)) * 100)
    return p ? t('{gap} % par rapport au meilleur', { gap: `${better === 'high' ? '−' : '+'}${p}` }) : null
  }
  return (
    <div className="spots spots--ranked">
      {sorted.map((r, i) => {
        const tier = sorted.length > 1 ? tierOf(r.value * sign, min, max) : 'top'
        const first = i === 0 || r.value === top
        const tile = (
          <SpotTile key={r.key} href={r.href} className={`spot--${tier}${first ? ' is-best' : ''}`}>
            {first ? <em className="spot-best">{best}</em> : null}
            <b>{typeof r.name === 'string' ? t(r.name) : r.name}</b>

            <span>{r.sub}</span>
            <div className="price">{r.show}</div>
            {first ? null : gap(r.value) ? <small className="spot-gap">{gap(r.value)}</small> : null}
            {r.extra}
          </SpotTile>
        )
        return r.action ? (
          <div key={r.key} className="spot-act">
            {tile}
            {r.action}
          </div>
        ) : (
          tile
        )
      })}
    </div>
  )
}
