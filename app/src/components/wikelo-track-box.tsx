'use client'

import Link from '@/components/link'
import { useHydrated } from '@/lib/local-store'
import { shareOut, type Order } from '@/lib/wikelo/progress'
import { setCount, track, untrack, useWikelo } from '@/lib/wikelo/store'
import { Icon } from './icon'
import { QtyStep } from './qty-step'
import { useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'

// follow a Wikelo contract, check it against the player's stock, count each item
export function WikeloTrackBox({ id, orders }: { id: string; orders: Order[] }) {
  const t = useT()
  const ready = useHydrated()
  const s = useWikelo()
  if (!ready) return <div className="wk-box wk-box--wait" aria-hidden="true" />
  const on = s.tracked.includes(id)
  const done = s.done[id]
  // a followed contract gets its share after the ones placed before it
  const before = on ? s.tracked.slice(0, s.tracked.indexOf(id)) : []
  const p = on && before.length ? null : shareOut([{ id, orders }], s.inv)[0]
  return (
    <div className={`panel wk-box${p?.ready ? ' is-ready' : ''}`}>
      <div className="wk-box-head">
        <span className="eyebrow eyebrow--amber">{t('Mon suivi')}</span>
        {done ? (
          <span className="chip chip--green">
            <Icon name="i-check" size={12} /> {t('Rendu le {date}', { date: new Date(done).toLocaleDateString(intlLocale()) })}
          </span>
        ) : null}
      </div>
      {p ? (
        <div className="wk-progress" style={{ '--r': p.ratio }}>
          <span className="wk-bar" aria-hidden="true" />
          <span className="wk-pct">
            {p.ready ? (
              <b className="wk-ready">
                <Icon name="i-check" size={13} /> {t('Tu as tout')}
              </b>
            ) : (
              <>
                <b>{Math.round(p.ratio * 100)} %</b> · {t('{done}/{total} objets réunis', { done: p.done, total: p.lines.length })}
              </>
            )}
          </span>
        </div>
      ) : (
        <p className="muted wk-box-note">
          {before.length > 1
            ? t('Suivi après {n} autres contrats : ta progression tient compte de ce qu’ils prennent.', { n: before.length })
            : t('Suivi après {n} autre contrat : ta progression tient compte de ce qu’ils prennent.', { n: before.length })}
        </p>
      )}
      <div className="wk-box-actions">
        {on ? (
          <button type="button" className="btn btn--ghost" onClick={() => untrack(id)} title={t('Ne plus suivre ce contrat')}>
            <Icon name="i-check" size={14} /> {t('Suivi')}
          </button>
        ) : (
          <button type="button" className="btn" onClick={() => track(id)}>
            <Icon name="i-bookmark" size={14} /> {t('Suivre ce contrat')}
          </button>
        )}
        <Link href="/wikelo/inventory" className="link-more">
          {t('Mon inventaire →')}
        </Link>
      </div>
    </div>
  )
}

export function WikeloCount({ id, need, name }: { id: string; need: number; name: string }) {
  const t = useT()
  const ready = useHydrated()
  const s = useWikelo()
  if (!ready) return null
  const have = s.inv[id] ?? 0
  return (
    <div className={`wk-count${have >= need ? ' is-ok' : ''}`}>
      <span className="muted">{t('J’en ai')}</span>
      <QtyStep value={have} onChange={(n) => setCount(id, n)} label={name} />
      {have >= need ? (
        <span className="wk-count-ok">
          <Icon name="i-check" size={13} /> {t('assez')}
        </span>
      ) : (
        <span className="muted">{t('encore {n}', { n: need - have })}</span>
      )}
    </div>
  )
}
