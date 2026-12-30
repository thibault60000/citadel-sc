'use client'

import { useMemo, useState } from 'react'
import { Icon } from '@/components/icon'
import { useT } from '@/i18n/client'
import type { ChangeKind } from '@/lib/changelog'

interface PatchItem {
  kind: ChangeKind
  kindLabel: string
  text: string
  link?: { href: string; label: string }
}

export interface PatchRelease {
  id: string
  date: string
  dateLabel: string
  version: string | null
  title: string
  items: PatchItem[]
}

type Filter = 'all' | ChangeKind

const INITIAL_COUNT = 4

export function PatchNotes({ releases }: { releases: PatchRelease[] }) {
  const t = useT()
  const [filter, setFilter] = useState<Filter>('all')
  const [expanded, setExpanded] = useState(false)

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: 0, new: 0, better: 0, fix: 0 }
    for (const r of releases) {
      for (const item of r.items) {
        c.all += 1
        c[item.kind] += 1
      }
    }
    return c
  }, [releases])

  const filtered = useMemo(() => {
    if (filter === 'all') return releases
    return releases.map((r) => ({ ...r, items: r.items.filter((i) => i.kind === filter) })).filter((r) => r.items.length > 0)
  }, [releases, filter])

  const visible = expanded ? filtered : filtered.slice(0, INITIAL_COUNT)
  const hiddenCount = Math.max(0, filtered.length - INITIAL_COUNT)
  const latestId = releases[0]?.id

  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: t('Toutes les modifs') },
    { id: 'new', label: t('Nouveau') },
    { id: 'better', label: t('Amélioré') },
    { id: 'fix', label: t('Corrigé') },
  ]

  return (
    <div className="mpn">
      <div className="mpn-bar">
        <div className="mpn-filters" role="tablist" aria-label={t('Filtrer les notes de version')}>
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              className={`mpn-filter mpn-filter--${f.id}${filter === f.id ? ' is-on' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              <span>{f.label}</span>
              <em>{counts[f.id]}</em>
            </button>
          ))}
        </div>

        <p className="mpn-count">{t('{n} mises à jour publiées', { n: releases.length })}</p>
      </div>

      <ol className="mpn-list">
        {visible.map((rel) => {
          const isLatest = rel.id === latestId
          return (
            <li key={rel.id} className={`mpn-rel${isLatest ? ' is-latest' : ''}`}>
              <div className="mpn-rail" aria-hidden="true">
                <span className="mpn-node" />
                <span className="mpn-line" />
              </div>

              <article className="mpn-card">
                <header className="mpn-card-hd">
                  <div className="mpn-meta">
                    {rel.version ? <span className="mpn-ver">v{rel.version}</span> : null}
                    {isLatest ? <span className="mpn-latest-badge">{t('Dernière version')}</span> : null}
                    <time dateTime={rel.date} className="mpn-date">
                      {rel.dateLabel}
                    </time>
                  </div>
                  <h3>{rel.title}</h3>
                </header>

                <ul className="mpn-changes">
                  {rel.items.map((item) => (
                    <li key={item.text} className="mpn-change">
                      <span className={`mpn-chip mpn-chip--${item.kind}`}>{item.kindLabel}</span>
                      <p>
                        {item.text}
                        {item.link ? (
                          <>
                            {' '}
                            <a className="mpn-link" href={item.link.href}>
                              {item.link.label} <span aria-hidden="true">→</span>
                            </a>
                          </>
                        ) : null}
                      </p>
                    </li>
                  ))}
                </ul>
              </article>
            </li>
          )
        })}
      </ol>

      {hiddenCount > 0 && (
        <div className="mpn-more">
          <button type="button" className="btn btn--ghost mpn-more-btn" onClick={() => setExpanded((v) => !v)}>
            <Icon name={expanded ? 'i-arrow-up' : 'i-arrow-down'} size={15} />
            <span>{expanded ? t('Réduire l’historique') : t('Voir les {n} versions précédentes', { n: hiddenCount })}</span>
          </button>
        </div>
      )}
    </div>
  )
}
