'use client'

import { useMemo, useState } from 'react'
import type { CompareOption } from '@/lib/compare/families'
import { num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import { Icon } from './icon'
import { PartTier } from './part-tier'
import { Pic } from './pic'

// filters on what tells items apart (size, class, grade…), a search by name, and a scrolling list

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
// most rows drawn at once; filters and search narrow the rest
const SHOWN = 80
// more values than this would be a wall of chips (the maker usually)
const MAX_VALUES = 14
const GRADES = ['A', 'B', 'C', 'D']
// ship sizes, smallest first (src/lib/ui.ts SIZES)
const SHIP_SIZES = ['Très petit', 'Petit', 'Moyen', 'Grand', 'Très grand', 'Capital']
const rank = (list: string[], v: string) => (list.includes(v) ? list.indexOf(v) : list.length)

// sizes and grades by rank, the rest by name
function order(key: string, values: string[]) {
  if (key === 'Grade') return values.sort((a, b) => GRADES.indexOf(a) - GRADES.indexOf(b))
  if (values.every((v) => /^S\d+$/.test(v))) return values.sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
  if (values.some((v) => SHIP_SIZES.includes(v)))
    return values.sort((a, b) => rank(SHIP_SIZES, a) - rank(SHIP_SIZES, b) || a.localeCompare(b, intlLocale(), { numeric: true }))
  return values.sort((a, b) => a.localeCompare(b, intlLocale()))
}

export function CompareList({
  options,
  chosen,
  onToggle,
  current,
  full = false,
  label,
  autoFocus = false,
}: {
  options: (CompareOption & { price?: number })[] | null
  chosen: string[]
  onToggle: (o: CompareOption, on: boolean) => void
  // the item of the page on screen
  current?: string
  // no room for another, so only picked items can be clicked (to take them out)
  full?: boolean
  label: string
  autoFocus?: boolean
}) {
  const t = useT()
  const [q, setQ] = useState('')
  const [on, setOn] = useState<Record<string, string>>({})
  // filters fold away by default, the list first
  const [open, setOpen] = useState(false)

  // only filters with two values at least, and not too many
  const filters = useMemo(() => {
    const by = new Map<string, Map<string, number>>()
    for (const o of options ?? [])
      for (const [k, v] of o.facets ?? []) {
        const m = by.get(k) ?? new Map<string, number>()
        m.set(v, (m.get(v) ?? 0) + 1)
        by.set(k, m)
      }
    return [...by]
      .filter(([, m]) => m.size >= 2 && m.size <= MAX_VALUES)
      .map(([key, m]) => ({ key, values: order(key, [...m.keys()]).map((v) => ({ v, n: m.get(v)! })) }))
  }, [options])

  const hits = useMemo(() => {
    const n = norm(q.trim())
    const want = Object.entries(on)
    return (options ?? []).filter(
      (o) =>
        want.every(([k, v]) => o.facets?.some(([fk, fv]) => fk === k && fv === v)) &&
        (!n || norm(`${o.name} ${o.sub ?? ''} ${(o.facets ?? []).map((f) => f[1]).join(' ')}`).includes(n)),
    )
  }, [options, q, on])
  const narrowed = q.trim() || Object.keys(on).length

  return (
    <div className="cpl">
      <div className="cpl-bar">
        <label className="cpk-search">
          <Icon name="i-search" size={15} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('Chercher par nom')}
            aria-label={t('Chercher dans {label}', { label })}
            autoFocus={autoFocus}
          />
        </label>
        {filters.length ? (
          <button
            type="button"
            className={`cpl-toggle${open ? ' is-open' : ''}${Object.keys(on).length ? ' is-active' : ''}`}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <Icon name="i-filter" size={14} />
            {t('Filtres')}
            {Object.keys(on).length ? <em>{Object.keys(on).length}</em> : null}
            <Icon name="i-chevron" size={13} />
          </button>
        ) : null}
      </div>
      {filters.length && open ? (
        <div className="cpl-filters">
          {filters.map((f) => (
            <div key={f.key} className="cpl-filter" role="group" aria-label={t(f.key)}>
              <span className="cpl-filter-key">{t(f.key)}</span>
              <button type="button" className={`cpl-chip${on[f.key] ? '' : ' is-on'}`} aria-pressed={!on[f.key]} onClick={() => setOn(drop(on, f.key))}>
                {t('Tous')}
              </button>
              {f.values.map(({ v, n }) => (
                <button
                  key={v}
                  type="button"
                  className={`cpl-chip${on[f.key] === v ? ' is-on' : ''}${f.key === 'Grade' ? ` part-tier-grade--${v}` : ''}`}
                  aria-pressed={on[f.key] === v}
                  onClick={() => setOn(on[f.key] === v ? drop(on, f.key) : { ...on, [f.key]: v })}
                >
                  {t(v)} <em>{n}</em>
                </button>
              ))}
            </div>
          ))}
        </div>
      ) : null}
      {options == null ? null : hits.length ? (
        <>
          <p className="cpl-count muted">
            {narrowed ? t('{n} sur {total}', { n: hits.length, total: options.length }) : t('{total} au choix', { total: options.length })}
            {narrowed ? (
              <button
                type="button"
                className="cpl-reset"
                onClick={() => {
                  setQ('')
                  setOn({})
                }}
              >
                {t('Tout effacer')}
              </button>
            ) : null}
          </p>
          <ul className="cpk-list">
            {hits.slice(0, SHOWN).map((o) => {
              const picked = chosen.includes(o.key)
              const mine = o.key === current
              return (
                <li key={o.key}>
                  <button
                    type="button"
                    className={`cpk-item${picked ? ' is-on' : ''}`}
                    aria-pressed={picked}
                    disabled={full && !picked}
                    onClick={() => onToggle(o, picked)}
                  >
                    <span className="cpk-item-pic">
                      <Pic src={o.image} alt="" icon="i-swap" width={52} />
                    </span>
                    <span className="cpk-item-main">
                      <b>{o.name}</b>
                      {o.tier ? <PartTier size={o.tier.size} cls={o.tier.cls} grade={o.tier.grade} /> : null}
                      {mine || o.sub ? <span>{mine ? `${t('Cette page')}${o.sub ? ` · ${o.sub}` : ''}` : o.sub}</span> : null}
                    </span>
                    {o.price != null ? <span className="cpk-item-price">{num(o.price)} aUEC</span> : null}
                    <span className="cpk-item-tick" aria-hidden="true">
                      {picked ? <Icon name="i-check" size={13} /> : '+'}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          {hits.length > SHOWN ? (
            <p className="cpk-more muted">{t('{n} de plus : affine avec les filtres ou la recherche.', { n: hits.length - SHOWN })}</p>
          ) : null}
        </>
      ) : (
        <p className="cpk-wait">{t('Rien ne correspond : essaie un autre filtre.')}</p>
      )}
    </div>
  )
}

function drop(on: Record<string, string>, key: string) {
  const next = { ...on }
  delete next[key]
  return next
}
