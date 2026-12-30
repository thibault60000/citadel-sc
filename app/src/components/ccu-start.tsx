'use client'

import { useState } from 'react'
import { climb, worth, type LtiStart, type Proposal } from '@/lib/ccu/model'
import { addChain } from '@/lib/ccu/store'
import type { FleetCatalog, FleetCatShip } from '@/lib/fleet/catalog'
import { useT } from '@/i18n/client'
import { Icon } from './icon'
import { Chosen, ShipLink, ShipPick, Thumb, usd, type Names } from './ccu-shared'

// ways into a new chain: pick its ends by hand, or take a ready-made one

export function NewChain({
  cat,
  owned,
  lti,
  by,
  onDone,
}: {
  cat: FleetCatalog
  owned: FleetCatShip[]
  lti: LtiStart | null
  by: Map<string, FleetCatShip>
  onDone: () => void
}) {
  const t = useT()
  const [start, setStart] = useState<FleetCatShip | null>(null)
  // the start came from the store's cheapest LTI ship, so the chain keeps its LTI flag and price
  const [fromLti, setFromLti] = useState(false)
  const [goal, setGoal] = useState<FleetCatShip | null>(null)
  const v0 = start ? worth(start.slug, cat.prices) : null
  const reach = (s: FleetCatShip) => {
    const v = worth(s.slug, cat.prices)
    return v0 == null || v == null || v >= v0
  }
  return (
    <div className="ccu-card ccu-new">
      <div>
        <h3>{t('Départ')}</h3>
        {start ? (
          <Chosen
            name={fromLti ? `${start.name} · LTI` : start.name}
            onClear={() => {
              setStart(null)
              setFromLti(false)
            }}
          />
        ) : (
          <>
            {lti ? (
              <button
                type="button"
                className="btn btn--ghost ccu-lti-pick"
                onClick={() => {
                  setStart(cat.ships.find((s) => s.slug === lti.slug) ?? null)
                  setFromLti(true)
                }}
              >
                <span className="ccu-lti-badge">LTI</span>{' '}
                {t('Le moins cher : {ship} · {price}', {
                  ship: lti.name,
                  price: usd(lti.cents),
                })}
              </button>
            ) : null}
            <ShipPick
              ships={cat.ships}
              suggest={owned}
              by={by}
              placeholder={t('Aurora, Mustang, Avenger…')}
              label={t('Vaisseau de départ')}
              onPick={setStart}
            />
          </>
        )}
      </div>
      <div>
        <h3>{t('Objectif (facultatif)')}</h3>
        {goal ? (
          <Chosen name={goal.name} onClear={() => setGoal(null)} />
        ) : (
          <ShipPick ships={cat.ships.filter(reach)} by={by} placeholder={t('Carrack, Polaris, Idris…')} label={t('Vaisseau visé')} onPick={setGoal} />
        )}
      </div>
      <div className="ccu-new-go">
        <button
          type="button"
          className="btn"
          disabled={!start}
          onClick={() => {
            if (!start) return
            // with a goal and warbonds on the way, the chain starts already climbing
            const up = goal ? climb(start.slug, goal.slug, cat.prices) : null
            const steps = up?.steps ?? (goal ? [{ slug: goal.slug, warbond: false }] : [])
            if (fromLti && lti)
              addChain(start.slug, goal?.slug ?? null, steps, 'lti', {
                lti: true,
                paid: lti.cents,
                warbond: lti.warbond,
              })
            else addChain(start.slug, goal?.slug ?? null, steps)
            onDone()
          }}
        >
          <Icon name="i-check" size={15} /> {t('Créer la chaîne')}
        </button>
        <button type="button" className="btn btn--ghost" onClick={onDone}>
          {t('Annuler')}
        </button>
      </div>
    </div>
  )
}

// a ready-made chain: the ship to take, the warbond rungs above it, and one button
export function StartCard({
  tag,
  title,
  slug,
  cents,
  warbond,
  note,
  up,
  by,
  name,
  onCreate,
  store,
}: {
  tag?: React.ReactNode
  title: string
  slug: string
  cents: number
  warbond?: boolean
  note?: string | null
  up: Proposal | null
  by: Map<string, FleetCatShip>
  name: Names
  onCreate: () => void
  store?: string | null
}) {
  const t = useT()
  return (
    <article className="ccu-card ccu-start">
      <Thumb by={by} slug={slug} className="cx-pic--lead" width={280} />
      <div className="ccu-start-body">
        <p className="ccu-start-tag">
          {tag} {title}
        </p>
        <h2>
          <ShipLink slug={slug} name={name} />{' '}
          <small>
            {usd(cents)}
            {warbond ? ' · Warbond' : ''}
          </small>
        </h2>
        {note ? <p className="ccu-warn">{note}</p> : null}
        {up ? <ProposalView p={up} from={slug} fromCents={cents} name={name} by={by} /> : null}
        <div className="ccu-start-go">
          <button type="button" className="btn" onClick={onCreate}>
            <Icon name="i-check" size={15} /> {t('Créer la chaîne')}
          </button>
          {store ? (
            <a className="btn btn--ghost" href={store} target="_blank" rel="noopener noreferrer">
              {t('Voir dans la boutique RSI')} <Icon name="i-external" size={13} />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  )
}

// a proposal as small pictures: the ship held, then each rung with what it adds
export function ProposalView({ p, from, fromCents, name, by }: { p: Proposal; from: string; fromCents?: number; name: Names; by: Map<string, FleetCatShip> }) {
  const t = useT()
  return (
    <div className="ccu-prop">
      <ol className="ccu-path">
        <li>
          <Thumb by={by} slug={from} className="cx-pic--sm" width={96} />
          <span>
            <b>{name(from)}</b>
            {fromCents != null ? <small>{usd(fromCents)}</small> : null}
          </span>
        </li>
        {p.steps.map((s) => (
          <li key={s.slug}>
            <Thumb by={by} slug={s.slug} className="cx-pic--sm" width={96} />
            <span>
              <b>{name(s.slug)}</b>
              <small>
                {s.warbond ? <span className="ccu-wb">Warbond</span> : null} +{usd(s.cents)}
              </small>
            </span>
          </li>
        ))}
      </ol>
      <p className="ccu-prop-sum">
        {t('Étapes : {cost}', { cost: usd(p.cost) })}
        {p.saving > 0 ? <em> · {t('−{saving} grâce aux Warbond', { saving: usd(p.saving) })}</em> : null}
      </p>
    </div>
  )
}
