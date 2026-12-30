'use client'

import { useMemo, useState } from 'react'
import { cheapestLti, climb, deals, RSI_HANGAR_URL, starter } from '@/lib/ccu/model'
import { addChain, useCcu } from '@/lib/ccu/store'
import type { FleetCatalog, FleetCatShip } from '@/lib/fleet/catalog'
import { useFleet } from '@/lib/fleet/store'
import { useHydrated } from '@/lib/local-store'
import { useT } from '@/i18n/client'
import { Icon } from './icon'
import { Loader } from './loader'
import { OwnedUpgrades } from './ccu-owned'
import { day, ShipLink, usd, type Names } from './ccu-shared'
import { ChainCard } from './ccu-chain'
import { NewChain, StartCard } from './ccu-start'
import '@/styles/fleet-page.css'
import '@/styles/ccu-chains.css'

// every figure is an estimate from the store's price list

type Cat = FleetCatalog

export function CcuPage({ cat }: { cat: Cat }) {
  const t = useT()
  const ready = useHydrated()
  if (!ready)
    return (
      <div className="flt-loading" aria-busy="true">
        <Loader size="lg" label={t('Ouverture des chaînes…')} />
      </div>
    )
  return <CcuTab cat={cat} />
}

function CcuTab({ cat }: { cat: Cat }) {
  const t = useT()
  const { chains, upgrades } = useCcu()
  const fleet = useFleet()
  const by = useMemo(() => new Map(cat.ships.map((s) => [s.slug, s])), [cat])
  const name: Names = (slug) => by.get(slug)?.name ?? slug
  const offers = useMemo(() => deals(cat.prices), [cat])
  const begin = useMemo(() => (chains.length ? null : starter(cat.prices)), [chains.length, cat])
  const lti = useMemo(() => cheapestLti(cat.lti), [cat])
  const ltiUp = useMemo(() => (lti ? climb(lti.slug, null, cat.prices) : null), [lti, cat])
  const [adding, setAdding] = useState(false)
  // « Mes upgrades » first when it has something or everything is empty; the chains when only those are filled
  const [tab, setTab] = useState<'mine' | 'chains' | 'deals'>(upgrades.length || !chains.length ? 'mine' : 'chains')
  const owned = useMemo(
    () => [...new Set(fleet.ships.map((s) => s.slug))].map((slug) => by.get(slug)).filter((s): s is FleetCatShip => Boolean(s)),
    [fleet.ships, by],
  )

  return (
    <section className="ccu" aria-label={t('CCU')}>
      <div className="ccu-tabs" role="tablist" aria-label={t('Parties de la page CCU')}>
        <button type="button" role="tab" aria-selected={tab === 'mine'} className={tab === 'mine' ? 'is-on' : ''} onClick={() => setTab('mine')}>
          {t('Mes upgrades')} <span className="ccu-n">{upgrades.length}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === 'chains'} className={tab === 'chains' ? 'is-on' : ''} onClick={() => setTab('chains')}>
          {t('Chaînes')} <span className="ccu-n">{chains.length}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === 'deals'} className={tab === 'deals' ? 'is-on' : ''} onClick={() => setTab('deals')}>
          {t('Promos Warbond')} <span className="ccu-n">{offers.length}</span>
        </button>
      </div>

      {tab === 'mine' ? <OwnedUpgrades cat={cat} by={by} name={name} /> : null}

      {tab === 'chains' ? (
        <>
          <p className="muted ccu-lead">
            {t('Une chaîne planifie plusieurs upgrades à la suite pour viser un vaisseau : à chaque étape, tu ne paies que la différence.')}
          </p>
          <div className="ccu-bar">
            <button type="button" className="btn" onClick={() => setAdding((v) => !v)} aria-expanded={adding}>
              <Icon name="i-route" size={15} /> {t('Nouvelle chaîne')}
            </button>
            <a className="btn btn--ghost" href={RSI_HANGAR_URL} target="_blank" rel="noopener noreferrer">
              {t('Mon hangar RSI')} <Icon name="i-external" size={13} />
            </a>
            {cat.pricesAt ? <span className="ccu-asof">{t('Prix du {d}', { d: day(cat.pricesAt) })}</span> : null}
          </div>

          {adding ? <NewChain cat={cat} owned={owned} lti={lti} by={by} onDone={() => setAdding(false)} /> : null}

          {lti || begin ? (
            <div className="ccu-starts">
              {lti ? (
                <StartCard
                  tag={<span className="ccu-lti-badge">LTI</span>}
                  title={t('Départ avec assurance à vie')}
                  slug={lti.slug}
                  cents={lti.cents}
                  warbond={lti.warbond}
                  note={
                    lti.live
                      ? null
                      : t('Plus en vente depuis le {d}', {
                          d: day(lti.lastSeen),
                        })
                  }
                  up={ltiUp}
                  by={by}
                  name={name}
                  onCreate={() =>
                    addChain(lti.slug, null, ltiUp?.steps ?? [], 'lti', {
                      lti: true,
                      paid: lti.cents,
                      warbond: lti.warbond,
                    })
                  }
                  store={lti.live && lti.url ? `https://robertsspaceindustries.com${lti.url}` : null}
                />
              ) : null}
              {begin ? (
                <StartCard
                  title={t('Montée Warbond du moment')}
                  slug={begin.slug}
                  cents={begin.cents}
                  up={begin.climb}
                  by={by}
                  name={name}
                  onCreate={() => addChain(begin.slug, null, begin.climb.steps, 'proposal')}
                />
              ) : null}
            </div>
          ) : !chains.length ? (
            <p className="muted ccu-empty">{t('Aucun upgrade Warbond en vente en ce moment : crée ta chaîne à la main.')}</p>
          ) : null}

          {chains.length ? (
            <div className="ccu-list">
              {chains.map((c) => (
                <ChainCard key={c.id} c={c} cat={cat} by={by} name={name} />
              ))}
            </div>
          ) : null}
        </>
      ) : null}

      {tab === 'deals' ? (
        <>
          {offers.length ? (
            <div className="ccu-deals">
              <h2>{t('Upgrades Warbond en vente')}</h2>
              <ul>
                {offers.map((d) => (
                  <li key={d.slug}>
                    <b>
                      <ShipLink slug={d.slug} name={name} />
                    </b>
                    <span className="ccu-wb">{usd(d.wb)}</span>
                    <s>{usd(d.std)}</s>
                    <em>−{usd(d.off)}</em>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : null}

      <p className="ccu-foot">{t('Estimations d’après la boutique : le panier RSI fait foi.')}</p>
    </section>
  )
}
