'use client'

import { useState } from 'react'
import { shareUrl } from '@/i18n/config'
import { useT } from '@/i18n/client'
import { edges } from '@/lib/compare/score'
import type { CompareItem, CompareProfile } from '@/lib/compare/types'
import { Block } from '@/components/page-layout'
import { Icon } from '@/components/icon'
import { Select } from '@/components/select'
import { signed, type StatGroup } from './shared'
import { ScoreTip } from './tips'

// the ranking for the chosen use, and the weights behind it
export function Verdict({
  items,
  ranked,
  winner,
  scores,
  weights,
  setWeights,
  profiles,
  profileId,
  setProfileId,
  profile,
  setPicked,
  weighted,
  colorOf,
}: {
  items: CompareItem[]
  ranked: CompareItem[]
  winner: CompareItem
  scores: Map<string, number | null>
  weights: Record<string, number>
  setWeights: (weights: Record<string, number>) => void
  profiles: CompareProfile[]
  profileId: string
  setProfileId: (id: string) => void
  profile: CompareProfile
  setPicked: (picked: boolean) => void
  weighted: StatGroup['stats']
  colorOf: (key: string) => string
}) {
  const t = useT()
  const [copied, setCopied] = useState(false)
  const share = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl(window.location.href))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // no clipboard: the address bar has the link
    }
  }

  return (
    <Block id="verdict" label={t('Verdict')}>
      <section className="cmp-verdict panel">
        <div className="cmp-verdict-top">
          <h2>
            <Icon name="i-check" size={18} /> {t('Verdict')}
          </h2>
          <Select
            size="sm"
            className="cmp-use"
            prefix={t('Pour')}
            icon="i-target"
            aria-label={t('Pour')}
            value={profileId}
            onChange={(id) => {
              const p = profiles.find((x) => x.id === id) ?? profiles[0]
              setPicked(true)
              setProfileId(p.id)
              setWeights(p.weights)
            }}
            options={profiles.map((p) => ({ value: p.id, label: t(p.label) }))}
          />
          <button type="button" className="cmp-share" onClick={share}>
            <Icon name={copied ? 'i-check' : 'i-ext'} size={14} />
            {copied ? t('Lien copié') : t('Partager')}
          </button>
        </div>
        <ol className="cmp-rank">
          {ranked.map((it, i) => {
            const s = scores.get(it.key)
            const e = it.key === winner.key ? null : edges(it, winner, weights)
            return (
              <li key={it.key} style={{ '--c': colorOf(it.key) }}>
                <span className="cmp-rank-n">{i + 1}</span>
                <div className="cmp-rank-body">
                  <div className="cmp-rank-line">
                    <b>{it.name}</b>
                    <span className="cmp-rank-bar" aria-hidden="true">
                      <i style={{ width: `${s ?? 0}%` }} />
                    </span>
                    <span className="cmp-rank-score">
                      {s ?? '—'}
                      <ScoreTip it={it} weights={weights} profile={t(profile.label)} score={s ?? null} />
                    </span>
                  </div>
                  {i === 0 ? (
                    <p className="cmp-rank-why">
                      {t('Le meilleur choix pour « {profile} » parmi ces {n}.', { profile: t(profile.label).toLowerCase(), n: items.length })}
                    </p>
                  ) : e && (e.better.length || e.worse.length) ? (
                    <p className="cmp-rank-why">
                      {t('Face au {name} :', { name: winner.name })}{' '}
                      {e.better.map((x) => (
                        <span key={x.id} className="cmp-edge is-up">
                          {t(x.label)} {x.pct != null ? signed(x.pct) : '▲'}
                        </span>
                      ))}
                      {e.worse.map((x) => (
                        <span key={x.id} className="cmp-edge is-down">
                          {t(x.label)} {x.pct != null ? signed(x.pct) : '▼'}
                        </span>
                      ))}
                    </p>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ol>
        <details className="cmp-weights">
          <summary>
            <Icon name="i-filter" size={13} /> {t('Ajuster ce qui compte')}
          </summary>
          <div className="cmp-weights-grid">
            {weighted.map((s) => (
              <label key={s.id}>
                <span>{t(s.label)}</span>
                <input
                  type="range"
                  min={0}
                  max={3}
                  step={0.5}
                  value={weights[s.id] ?? 0}
                  onChange={(e) => {
                    setPicked(true)
                    setWeights({ ...weights, [s.id]: Number(e.target.value) })
                  }}
                />
                <em>{weights[s.id] ? `×${weights[s.id]}` : '—'}</em>
              </label>
            ))}
          </div>
        </details>
      </section>
    </Block>
  )
}
