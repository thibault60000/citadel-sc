'use client'

import { useMemo, useState } from 'react'
import { clearDeliveries, setShip, useCargo, MAX_DELIVERIES } from '@/lib/cargo-plan/store'
import { planBays, scuOf, type Bay } from '@/lib/cargo-plan/place'
import { layoutHold } from '@/lib/ships/packing'
import { num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { useFleet } from '@/lib/fleet/store'
import { CargoShipSelect, type ChoosableShip } from '../cargo-ship-select'
import { InlineConfirm } from '../floating'
import { Icon } from '../icon'
import { AddForm } from './add-form'
import { DeliveryCard, History } from './deliveries'
import { BayList, HoldView } from './hold-view'
import { label, swatch, type PlanShip } from './shared'
import '@/styles/cargo-hold.css'
import '@/styles/cargo-plan.css'

// « Ma cargaison » loads crates exactly as the game does (src/lib/cargo-plan/place.ts); everything stays in this browser

const choosable = (list: PlanShip[]): ChoosableShip[] =>
  list.map((s) => ({ slug: s.slug, name: s.name, maker: s.maker, image: s.image, scu: s.scu, crate: Math.max(0, ...s.sizes) }))

export function CargoPlanner({ ships, fallback }: { ships: PlanShip[]; fallback: string }) {
  const t = useT()
  const state = useCargo()
  const ship = ships.find((s) => s.slug === state.ship) ?? ships.find((s) => s.slug === fallback) ?? ships[0]
  const fleet = useFleet()
  // fleet ships first (each once, in fleet order), then every other one
  const mine = useMemo(() => {
    const seen = new Set<string>()
    return fleet.ships
      .map((f) => (seen.has(f.slug) ? null : (seen.add(f.slug), ships.find((s) => s.slug === f.slug) ?? null)))
      .filter((s): s is PlanShip => s !== null)
  }, [fleet, ships])
  const [tab, setTab] = useState<'now' | 'done'>('now')
  const [focus, setFocus] = useState<string | null>(null)

  const bays = useMemo<Bay[]>(() => ship.hold.flatMap((g) => Array.from({ length: g.n }, () => ({ w: g.w, h: g.h, l: g.l, box: g.box }))), [ship])
  const slots = useMemo(() => layoutHold(ship.hold), [ship])
  const active = state.deliveries.filter((d) => d.status !== 'done')
  const done = state.deliveries.filter((d) => d.status === 'done')
  const plan = useMemo(
    () =>
      planBays(
        bays,
        ship.sizes,
        active.map((d) => ({ id: d.id, crates: d.crates, bay: d.bay })),
      ),
    [bays, ship, active],
  )

  const capacity = bays.reduce((a, b) => a + b.w * b.h * b.l, 0)
  const loaded = plan.used.reduce((a, b) => a + b, 0)
  const asked = active.reduce((a, d) => a + scuOf(d.crates), 0)
  const index = new Map(active.map((d, i) => [d.id, i]))
  const biggest = Math.max(0, ...ship.sizes)

  return (
    <div className="cp">
      <section className="panel cp-ship">
        <CargoShipSelect ships={choosable(ships)} mine={choosable(mine)} current={choosable([ship])[0]} onPick={setShip} />
        <div className="cp-gauges" aria-live="polite">
          <Gauge label={t('Chargé')} value={loaded} max={capacity} tone="cyan" />
          <Gauge label={t('Libre')} value={Math.max(0, capacity - loaded)} max={capacity} tone="green" />
          <div className="cp-max">
            <span>{t('Plus grosse caisse')}</span>
            <b>{biggest} SCU</b>
          </div>
        </div>
        {asked > loaded ? (
          <p className="cp-warn" role="status">
            <Icon name="i-alert" size={15} />
            {t('{scu} SCU de caisses ne rentrent pas dans cette soute.', { scu: num(asked - loaded) })}
          </p>
        ) : null}
      </section>

      <div className="cp-cols">
        <section className="cp-list" aria-label={t('Livraisons')}>
          <div className="cp-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'now'} className={tab === 'now' ? 'is-on' : ''} onClick={() => setTab('now')}>
              {t('En cours')} <span className="cp-n">{active.length}</span>
            </button>
            <button type="button" role="tab" aria-selected={tab === 'done'} className={tab === 'done' ? 'is-on' : ''} onClick={() => setTab('done')}>
              {t('Livrées')} <span className="cp-n">{done.length}</span>
            </button>
          </div>

          {tab === 'now' ? (
            <>
              <AddForm ship={ship} full={state.deliveries.length >= MAX_DELIVERIES} open={!active.length} />
              {active.length ? (
                <ul className="cp-deliveries">
                  {active.map((d, i) => (
                    <DeliveryCard
                      key={d.id}
                      d={d}
                      i={i}
                      last={i === active.length - 1}
                      bays={bays}
                      left={plan.left.filter((l) => l.load === d.id)}
                      lit={focus === d.id}
                      onFocus={(on) => setFocus(on ? d.id : null)}
                    />
                  ))}
                </ul>
              ) : (
                <p className="muted cp-empty">
                  {t('Ajoute les livraisons que tu vas transporter : le plan range leurs caisses dans la soute, comme le jeu les charge.')}
                </p>
              )}
              {active.length ? (
                <div className="cp-foot">
                  <InlineConfirm
                    label={t('Tout retirer')}
                    question={t('Retirer les livraisons en cours ?')}
                    yes={t('Oui')}
                    onConfirm={() => clearDeliveries(false)}
                  />
                </div>
              ) : null}
            </>
          ) : (
            <History list={done} />
          )}
        </section>

        <section className="cp-view" aria-label={t('Plan de chargement')}>
          <HoldView bays={bays} slots={slots} put={plan.put} index={index} focus={focus} used={plan.used} />
          {active.length ? (
            <ul className="cp-legend">
              {active.map((d, i) => (
                <li key={d.id} className={focus === d.id ? 'is-lit' : ''} onMouseEnter={() => setFocus(d.id)} onMouseLeave={() => setFocus(null)}>
                  <i style={{ background: swatch(i) }} aria-hidden="true" />
                  {label(d, i, t)} <small>{num(scuOf(d.crates))} SCU</small>
                </li>
              ))}
            </ul>
          ) : null}
          <BayList bays={bays} used={plan.used} />
        </section>
      </div>
    </div>
  )
}

function Gauge({ label, value, max, tone }: { label: string; value: number; max: number; tone: 'cyan' | 'green' }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div className={`cp-gauge cp-gauge--${tone}`}>
      <span>{label}</span>
      <b>
        {num(value)} <small>/ {num(max)} SCU</small>
      </b>
      <i style={{ '--w': `${pct}%` }} aria-hidden="true" />
    </div>
  )
}
