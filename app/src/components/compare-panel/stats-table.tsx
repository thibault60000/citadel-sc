'use client'

import { useMemo, useState } from 'react'
import { useT } from '@/i18n/client'
import { bestOf, statMap } from '@/lib/compare/score'
import type { CompareItem, CompareStat } from '@/lib/compare/types'
import { Block } from '@/components/page-layout'
import { Icon, type IconName } from '@/components/icon'
import { STAT_ICON, StatGlyph, type StatIcon } from '@/components/stat-glyph'
import { fmt, signed, type StatGroup } from './shared'

export function StatsTable({
  items,
  groups,
  reference,
  colorOf,
}: {
  items: CompareItem[]
  groups: StatGroup[]
  reference: CompareItem
  colorOf: (key: string) => string
}) {
  const t = useT()
  const [diffOnly, setDiffOnly] = useState(false)
  const [closed, setClosed] = useState<string[]>([])
  const maps = useMemo(() => new Map(items.map((it) => [it.key, statMap(it)])), [items])
  const cell = (key: string, id: string): CompareStat | undefined => maps.get(key)?.get(id)

  return (
    <Block id="table" label={t('Détail des stats')}>
      <section className="cmp-table panel">
        <div className="cmp-table-top">
          <h2>
            <Icon name="i-filter" size={18} /> {t('Détail')}
          </h2>
          <label className="cmp-switch">
            <input type="checkbox" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} />
            {t('Seulement les différences')}
          </label>
        </div>
        <div className="cmp-scroll">
          <table>
            <thead>
              <tr>
                <th />
                {items.map((it) => (
                  <th key={it.key} style={{ '--c': colorOf(it.key) }}>
                    <span className="cmp-th">{it.name}</span>
                  </th>
                ))}
              </tr>
            </thead>
            {groups.map((g) => {
              const shut = closed.includes(g.id)
              const rows = g.stats.filter((s) => {
                const vals = items.map((it) => cell(it.key, s.id)?.v ?? null)
                if (vals.every((v) => v == null) && !items.some((it) => cell(it.key, s.id)?.text)) return false
                return !diffOnly || new Set(vals.map(String)).size > 1
              })
              if (!rows.length) return null
              return (
                <tbody key={g.id}>
                  <tr className="cmp-group">
                    <th colSpan={items.length + 1}>
                      <button type="button" onClick={() => setClosed(shut ? closed.filter((x) => x !== g.id) : [...closed, g.id])} aria-expanded={!shut}>
                        <Icon name={g.icon as IconName} size={14} />
                        {t(g.label)}
                        <Icon name="i-chevron" size={12} />
                      </button>
                    </th>
                  </tr>
                  {shut
                    ? null
                    : rows.map((s) => {
                        const vals = items.map((it) => cell(it.key, s.id)?.v ?? null)
                        const best = bestOf(vals, s.better)
                        const max = Math.max(...vals.map((v) => Math.abs(v ?? 0)), 0)
                        const refV = cell(reference.key, s.id)?.v ?? null
                        return (
                          <tr key={s.id}>
                            <th scope="row">
                              {s.glyph && s.glyph in STAT_ICON ? (
                                <span className="cmp-glyph">
                                  <StatGlyph name={s.glyph as StatIcon} size={14} />
                                </span>
                              ) : null}
                              {t(s.label)}
                              {s.unit ? <small> {s.unit}</small> : null}
                            </th>
                            {items.map((it) => {
                              const c = cell(it.key, s.id)
                              const v = c?.v ?? null
                              const isBest = best != null && v === best
                              const delta =
                                it.key !== reference.key && v != null && refV != null && refV !== 0 && v !== refV ? ((v - refV) / Math.abs(refV)) * 100 : null
                              const good = delta != null && s.better ? (s.better === 'high' ? delta > 0 : delta < 0) : null
                              return (
                                <td key={it.key} className={isBest ? 'is-best' : undefined} style={{ '--c': colorOf(it.key) }}>
                                  <span className="cmp-val">
                                    {isBest ? <Icon name="i-check" size={12} /> : null}
                                    {c?.text != null ? t(c.text) : fmt(v)}
                                  </span>
                                  {v != null && max > 0 ? (
                                    <span className="cmp-bar" aria-hidden="true">
                                      <i style={{ width: `${Math.max(3, (Math.abs(v) / max) * 100)}%` }} />
                                    </span>
                                  ) : null}
                                  {delta != null ? (
                                    <span className={`cmp-delta${good === true ? ' is-up' : good === false ? ' is-down' : ''}`}>{signed(delta)}</span>
                                  ) : null}
                                </td>
                              )
                            })}
                          </tr>
                        )
                      })}
                </tbody>
              )
            })}
          </table>
        </div>
      </section>
    </Block>
  )
}
