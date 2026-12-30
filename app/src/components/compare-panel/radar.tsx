'use client'

import { useT } from '@/i18n/client'
import type { CompareItem } from '@/lib/compare/types'
import { COLORS } from './shared'

// one polygon per item, each axis the mean of a group's rated stats
export function Radar({ items, axes }: { items: CompareItem[]; axes: { id: string; label: string }[] }) {
  const t = useT()
  const R = 110
  const C = 150
  const point = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i / axes.length) * Math.PI * 2
    return [C + Math.cos(a) * r, C + Math.sin(a) * r] as const
  }
  const level = (it: CompareItem, gid: string) => {
    const g = it.groups.find((x) => x.id === gid)
    const p = (g?.stats ?? []).map((s) => s.pct).filter((x): x is number => x != null)
    return p.length ? p.reduce((a, b) => a + b, 0) / p.length : 0
  }
  return (
    <svg viewBox="-70 -6 440 312" className="cmp-radar" role="img" aria-label={t('Forces et faiblesses par catégorie')}>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon key={f} points={axes.map((_, i) => point(i, R * f).join(',')).join(' ')} className="cmp-radar-ring" />
      ))}
      {axes.map((a, i) => {
        const [x, y] = point(i, R)
        const [lx, ly] = point(i, R + 22)
        return (
          <g key={a.id}>
            <line x1={C} y1={C} x2={x} y2={y} className="cmp-radar-axis" />
            <text x={lx} y={ly} textAnchor={Math.abs(lx - C) < 8 ? 'middle' : lx > C ? 'start' : 'end'} dominantBaseline="middle" className="cmp-radar-label">
              {t(a.label)}
            </text>
          </g>
        )
      })}
      {items.map((it, k) => (
        <polygon
          key={it.key}
          points={axes.map((a, i) => point(i, Math.max(4, R * level(it, a.id))).join(',')).join(' ')}
          style={{ '--c': COLORS[k % COLORS.length] }}
          className="cmp-radar-shape"
        />
      ))}
    </svg>
  )
}
