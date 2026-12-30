'use client'

// every issue of the magazine, searched by ship, system or story
import { useState } from 'react'
import { useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import { findIssues, JUMP_POINT_KINDS, type JumpPointIssue, type JumpPointKind } from '@/lib/jump-point'
import { Icon } from './icon'
import { Select } from './select'

const KINDS = Object.keys(JUMP_POINT_KINDS) as JumpPointKind[]

export function JumpPointList({ issues }: { issues: JumpPointIssue[] }) {
  const t = useT()
  const [q, setQ] = useState('')
  const [year, setYear] = useState('')
  const [kind, setKind] = useState<JumpPointKind | ''>('')
  const [oldest, setOldest] = useState(false)

  const found = findIssues(issues, q, year, kind)
  const list = oldest ? [...found].reverse() : found
  const years = [...new Set(issues.map((i) => i.date.slice(0, 4)))]
  const day = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(intlLocale(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

  return (
    <>
      <div className="jp-bar">
        <label className="jp-search">
          <Icon name="i-search" size={16} />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('Vaisseau, système, récit…')}
            aria-label={t('Chercher dans les numéros')}
          />
        </label>
        <Select
          size="sm"
          aria-label={t('Année')}
          value={year}
          options={[{ value: '', label: t('Toutes les années') }, ...years.map((y) => ({ value: y, label: y }))]}
          onChange={setYear}
        />
        <Select
          size="sm"
          aria-label={t('Rubrique')}
          value={kind}
          options={[{ value: '' as const, label: t('Toutes les rubriques') }, ...KINDS.map((k) => ({ value: k, label: t(JUMP_POINT_KINDS[k]) }))]}
          onChange={setKind}
        />
        <button type="button" className="btn btn--ghost" onClick={() => setOldest(!oldest)}>
          <Icon name={oldest ? 'i-arrow-up' : 'i-arrow-down'} size={14} />
          {oldest ? t('Plus anciens d’abord') : t('Plus récents d’abord')}
        </button>
        <span className="muted" role="status">
          {t('{n} numéros', { n: list.length })}
        </span>
      </div>

      {list.length ? (
        <ul className="jp-list">
          {list.map((i) => (
            <li key={i.id} className="card jp-issue">
              <p className="jp-top">
                <b>{i.id}</b>
                <time dateTime={i.date}>{day(i.date)}</time>
                {i.pages ? <span>{t('{n} pages', { n: i.pages })}</span> : null}
              </p>
              <h2>{i.title}</h2>
              {i.articles.length ? (
                <ul className="jp-contents">
                  {i.articles.map(([k, name], at) => (
                    <li key={at}>
                      <small>{t(JUMP_POINT_KINDS[k])}</small>
                      <span>{name}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">{t('Sommaire pas encore relevé.')}</p>
              )}
              {i.url ? (
                <a className="jp-link" href={i.url} target="_blank" rel="noreferrer">
                  {t('Annonce officielle')} <Icon name="i-external" size={13} />
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{t('Aucun numéro ne correspond.')}</p>
      )}
    </>
  )
}
