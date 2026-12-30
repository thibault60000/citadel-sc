'use client'

import { useT } from '@/i18n/client'
import { statMap } from '@/lib/compare/score'
import type { CompareItem, CompareShipPart } from '@/lib/compare/types'
import { FloatTip } from '@/components/float-tip'
import { PartTier } from '@/components/part-tier'
import { Pic } from '@/components/pic'

// a stock part on hover or focus, fixed over the page since the loadout table scrolls sideways and would cut it
export function PartCard({ p, x, y }: { p: CompareShipPart; x: number; y: number }) {
  const t = useT()
  const i = p.info!
  return (
    <span className="cmp-part-card" role="tooltip" style={{ left: x, top: y }}>
      <span className="cmp-part-head">
        <span className="cmp-part-pic">
          <Pic src={i.image} alt="" icon="i-chip" width={64} />
        </span>
        <span>
          <b>{p.name}</b>
          <PartTier size={p.size} cls={i.class} grade={i.grade} />
          {i.maker ? <small>{i.maker}</small> : null}
          {i.kind ? <small>{t(i.kind)}</small> : null}
        </span>
      </span>
      {i.rows.length ? (
        <span className="cmp-part-rows">
          {i.rows.map(([k, v]) => (
            <span key={k}>
              <span>{t(k)}</span>
              <em>{v}</em>
            </span>
          ))}
        </span>
      ) : null}
      {p.count > 1 ? <span className="cmp-part-note">{t('{n} montés sur ce vaisseau', { n: p.count })}</span> : null}
    </span>
  )
}

// how one item's score is made: each weighted stat, its rank in the family, what it adds
export function ScoreTip({ it, weights, profile, score: total }: { it: CompareItem; weights: Record<string, number>; profile: string; score: number | null }) {
  const t = useT()
  const all = !Object.keys(weights).length
  const rows = [...statMap(it).values()]
    .filter((s) => s.pct != null && (all ? true : (weights[s.id] ?? 0) > 0))
    .map((s) => ({ s, w: all ? 1 : weights[s.id], p: Math.round((s.pct ?? 0) * 100) }))
    .sort((a, b) => b.w - a.w || b.p - a.p)
  const sum = rows.reduce((a, r) => a + r.w, 0)
  return (
    <FloatTip label={t('Comment ce score est calculé')} button="?" className="cmp-tip-btn">
      <span className="cmp-tip-pop">
        <b>{t('{score}/100 pour « {profile} »', { score: total ?? '—', profile })}</b>
        <span className="cmp-tip-text">
          {t(
            'Chaque stat est placée parmi tous les {family} du site : 100 = le meilleur, 0 = le moins bon. Le score est la moyenne de ces places, pondérée selon l’usage choisi (réglable dans « Ajuster ce qui compte »).',
            { family: t(it.familyLabel).toLowerCase() },
          )}
        </span>
        {rows.length ? (
          <span className="cmp-tip-rows">
            {rows.slice(0, 10).map(({ s, w, p }) => (
              <span key={s.id} className="cmp-tip-row">
                <span>{t(s.label)}</span>
                <span className="cmp-tip-bar" aria-hidden="true">
                  <i style={{ width: `${p}%` }} />
                </span>
                <em>{p}</em>
                <small>{sum ? `${Math.round((w / sum) * 100)} %` : ''}</small>
              </span>
            ))}
            <span className="cmp-tip-legend">{t('place dans la famille · part du score')}</span>
          </span>
        ) : (
          <span className="cmp-tip-text">{t('Aucune stat notée pour cet usage.')}</span>
        )}
      </span>
    </FloatTip>
  )
}
