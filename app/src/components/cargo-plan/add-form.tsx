'use client'

import { useEffect, useRef, useState } from 'react'
import { addDelivery } from '@/lib/cargo-plan/store'
import { countOf, scuOf, splitScu, type Crates } from '@/lib/cargo-plan/place'
import { CRATE_SIZES, type CrateSize } from '@/lib/ships/cargo'
import { num, plural } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { useHydrated } from '@/lib/local-store'
import { Icon } from '../icon'
import { Select } from '../select'
import type { PlanShip } from './shared'

export function AddForm({ ship, full, open }: { ship: PlanShip; full: boolean; open: boolean }) {
  const t = useT()
  const [name, setName] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [reward, setReward] = useState('')
  const [crates, setCrates] = useState<Crates>({})
  const [total, setTotal] = useState('')
  const [picked, setPicked] = useState<CrateSize | null>(null)
  // open for a first delivery; with a saved list it folds once the browser's storage is read, then stays as left
  const [shown, setShown] = useState(true)
  const first = useRef(true)
  const hydrated = useHydrated()
  useEffect(() => {
    if (!hydrated || !first.current) return
    first.current = false
    if (!open) setShown(false)
  }, [hydrated, open])
  // the biggest crate of the ship until another is picked, and a pick stays only while the ship takes that size
  const box = picked && ship.sizes.includes(picked) ? picked : (Math.max(...ship.sizes) as CrateSize)
  const scu = scuOf(crates)
  const set = (size: CrateSize, n: number) => setCrates((c) => ({ ...c, [size]: Math.max(0, Math.min(999, n)) }))
  const reset = () => {
    setName('')
    setFrom('')
    setTo('')
    setReward('')
    setCrates({})
    setTotal('')
  }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!scu || full) return
    const clean: Crates = {}
    for (const s of CRATE_SIZES) if (crates[s]) clean[s] = crates[s]
    addDelivery({
      name: name.trim().slice(0, 60),
      from: from.trim().slice(0, 60),
      to: to.trim().slice(0, 60),
      crates: clean,
      reward: Number(reward) > 0 ? Math.round(Number(reward)) : null,
    })
    reset()
  }
  return (
    <details className="panel cp-add" open={shown} onToggle={(e) => setShown(e.currentTarget.open)}>
      <summary>
        <Icon name="i-box" size={16} /> {t('Ajouter une livraison')}
      </summary>
      <form onSubmit={submit}>
        <div className="cp-fields">
          <label>
            <span>{t('Nom ou contrat')}</span>
            <input id="cp-name" value={name} maxLength={60} placeholder={t('Contrat Covalex, minerai de Daymar…')} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            <span>{t('Chargement')}</span>
            <input id="cp-from" value={from} maxLength={60} placeholder="Area18" onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label>
            <span>{t('Destination')}</span>
            <input id="cp-to" value={to} maxLength={60} placeholder="Lorville" onChange={(e) => setTo(e.target.value)} />
          </label>
          <label>
            <span>{t('Prime (aUEC)')}</span>
            <input
              id="cp-reward"
              type="number"
              inputMode="numeric"
              min={0}
              max={99999999}
              value={reward}
              placeholder="0"
              onChange={(e) => setReward(e.target.value)}
            />
          </label>
        </div>

        <fieldset className="cp-crates">
          <legend>{t('Caisses')}</legend>
          <div className="cp-steppers">
            {ship.sizes.map((s) => (
              <div key={s} className="cp-step">
                <span>{s} SCU</span>
                <div>
                  <button
                    type="button"
                    onClick={() => set(s, (crates[s] ?? 0) - 1)}
                    disabled={!crates[s]}
                    aria-label={t('Une caisse de {size} SCU en moins', { size: s })}
                  >
                    −
                  </button>
                  <input
                    aria-label={t('Caisses de {size} SCU', { size: s })}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={999}
                    value={crates[s] ?? 0}
                    onChange={(e) => set(s, Number(e.target.value) || 0)}
                  />
                  <button type="button" onClick={() => set(s, (crates[s] ?? 0) + 1)} aria-label={t('Une caisse de {size} SCU en plus', { size: s })}>
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="cp-split">
            <label>
              <span>{t('Ou une quantité à répartir')}</span>
              <input
                id="cp-total"
                type="number"
                inputMode="numeric"
                min={0}
                max={9999}
                value={total}
                placeholder="48"
                onChange={(e) => setTotal(e.target.value)}
              />
            </label>
            <label>
              <span>{t('en caisses de')}</span>
              <Select
                value={String(box)}
                onChange={(v) => setPicked(Number(v) as CrateSize)}
                options={ship.sizes.map((s) => ({ value: String(s), label: t('{size} SCU au plus', { size: s }), icon: 'i-box' as const }))}
              />
            </label>
            <button type="button" className="btn btn--ghost" disabled={!Number(total)} onClick={() => setCrates(splitScu(Number(total), box, ship.sizes))}>
              {t('Répartir')}
            </button>
          </div>
        </fieldset>

        <div className="cp-submit">
          <span className="muted">
            {scu ? t('{scu} SCU en {n} {crates}', { scu: num(scu), n: num(countOf(crates)), crates: plural(countOf(crates), 'caisse') }) : t('Aucune caisse')}
          </span>
          <button type="submit" className="btn" disabled={!scu || full}>
            {full ? t('Liste pleine') : t('Ajouter à la cargaison')}
          </button>
        </div>
      </form>
    </details>
  )
}
