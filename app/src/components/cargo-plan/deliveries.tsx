'use client'

import { clearDeliveries, markDelivered, moveDelivery, patchDelivery, removeDelivery, type Delivery } from '@/lib/cargo-plan/store'
import { scuOf, type Bay, type Left } from '@/lib/cargo-plan/place'
import { CRATE_SIZES } from '@/lib/ships/cargo'
import { num, plural } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { InlineConfirm } from '../floating'
import { Icon } from '../icon'
import { Select } from '../select'
import { label, swatch } from './shared'

export function DeliveryCard({
  d,
  i,
  last,
  bays,
  left,
  lit,
  onFocus,
}: {
  d: Delivery
  i: number
  last: boolean
  bays: Bay[]
  left: Left[]
  lit: boolean
  onFocus: (on: boolean) => void
}) {
  const t = useT()
  const loaded = d.status === 'loaded'
  const tooBig = left.filter((l) => l.why === 'size')
  const noRoom = left.filter((l) => l.why === 'room')
  return (
    <li
      className={`cp-card${lit ? ' is-lit' : ''}${loaded ? ' is-loaded' : ''}`}
      style={{ '--dc': swatch(i) }}
      onMouseEnter={() => onFocus(true)}
      onMouseLeave={() => onFocus(false)}
    >
      <header>
        <i aria-hidden="true" />
        <h3>{label(d, i, t)}</h3>
        <span className="cp-tools">
          <button type="button" onClick={() => moveDelivery(d.id, -1)} disabled={!i} aria-label={t('Avancer')} title={t('Avancer')}>
            <Icon name="i-arrow-up" size={14} />
          </button>
          <button type="button" onClick={() => moveDelivery(d.id, 1)} disabled={last} aria-label={t('Reculer')} title={t('Reculer')}>
            <Icon name="i-arrow-down" size={14} />
          </button>
          <InlineConfirm label="" hint={t('Retirer cette livraison')} question={t('Retirer ?')} yes={t('Oui')} onConfirm={() => removeDelivery(d.id)} />
        </span>
      </header>
      {d.from || d.to ? (
        <p className="cp-route">
          {d.from || '?'} <Icon name="i-route" size={13} /> {d.to || '?'}
          {d.reward ? <b>{num(d.reward)} aUEC</b> : null}
        </p>
      ) : d.reward ? (
        <p className="cp-route">
          <b>{num(d.reward)} aUEC</b>
        </p>
      ) : null}
      <p className="cp-chips">
        {CRATE_SIZES.filter((s) => d.crates[s]).map((s) => (
          <span key={s} className="chip">
            {d.crates[s]} × {s} SCU
          </span>
        ))}
        <span className="muted">= {num(scuOf(d.crates))} SCU</span>
      </p>
      {tooBig.length ? (
        <p className="cp-warn">
          <Icon name="i-alert" size={14} />
          {t('{n} {crates} trop grosses pour cette soute.', { n: tooBig.length, crates: plural(tooBig.length, 'caisse') })}
        </p>
      ) : null}
      {noRoom.length ? (
        <p className="cp-warn">
          <Icon name="i-alert" size={14} />
          {t('{n} {crates} sans place : la soute est pleine.', { n: noRoom.length, crates: plural(noRoom.length, 'caisse') })}
        </p>
      ) : null}
      <footer>
        <label className="cp-bay">
          <span>{t('Soute')}</span>
          <Select
            size="sm"
            value={d.bay == null ? '' : String(d.bay)}
            onChange={(v) => patchDelivery(d.id, { bay: v === '' ? null : Number(v) })}
            options={[
              { value: '', label: t('Automatique'), icon: 'i-recycle' as const },
              ...bays.map((_, k) => ({ value: String(k), label: t('Grille {n}', { n: k + 1 }), icon: 'i-grid' as const })),
            ]}
          />
        </label>
        <button
          type="button"
          className={`btn btn--ghost${loaded ? ' is-on' : ''}`}
          aria-pressed={loaded}
          onClick={() => patchDelivery(d.id, { status: loaded ? 'todo' : 'loaded' })}
        >
          <Icon name="i-box" size={14} /> {loaded ? t('Chargée') : t('Marquer chargée')}
        </button>
        <button type="button" className="btn" onClick={() => markDelivered(d.id)}>
          <Icon name="i-check" size={14} /> {t('Livrée')}
        </button>
      </footer>
    </li>
  )
}

export function History({ list }: { list: Delivery[] }) {
  const t = useT()
  if (!list.length) return <p className="muted cp-empty">{t('Les livraisons marquées « Livrée » arrivent ici, avec le total de la session.')}</p>
  const scu = list.reduce((a, d) => a + scuOf(d.crates), 0)
  const gain = list.reduce((a, d) => a + (d.reward ?? 0), 0)
  return (
    <>
      <dl className="cp-stats">
        <div>
          <dt>{t('Livraisons')}</dt>
          <dd>{num(list.length)}</dd>
        </div>
        <div>
          <dt>{t('Transporté')}</dt>
          <dd>{num(scu)} SCU</dd>
        </div>
        <div>
          <dt>{t('Gains')}</dt>
          <dd className="is-gain">{num(gain)} aUEC</dd>
        </div>
      </dl>
      <ul className="cp-deliveries cp-deliveries--done">
        {[...list].reverse().map((d, i) => (
          <li key={d.id} className="cp-card cp-card--done">
            <header>
              <h3>{label(d, list.length - 1 - i, t)}</h3>
              <span className="cp-tools">
                <button
                  type="button"
                  onClick={() => patchDelivery(d.id, { status: 'todo', done: undefined })}
                  aria-label={t('Remettre en cours')}
                  title={t('Remettre en cours')}
                >
                  <Icon name="i-undo" size={14} />
                </button>
                <InlineConfirm label="" hint={t('Retirer cette livraison')} question={t('Retirer ?')} yes={t('Oui')} onConfirm={() => removeDelivery(d.id)} />
              </span>
            </header>
            <p className="cp-route">
              {d.from || '?'} <Icon name="i-route" size={13} /> {d.to || '?'}
              <span className="muted">
                {num(scuOf(d.crates))} SCU{d.reward ? ` · ${num(d.reward)} aUEC` : ''}
              </span>
            </p>
          </li>
        ))}
      </ul>
      <div className="cp-foot">
        <InlineConfirm label={t('Vider l’historique')} question={t('Vider l’historique ?')} yes={t('Oui')} onConfirm={() => clearDeliveries(true)} />
      </div>
    </>
  )
}
