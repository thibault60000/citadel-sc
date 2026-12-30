// server side; a block whose subject is gone (a renamed ore) draws nothing
import type { ReactNode } from 'react'
import { Ingredients, ShipCard } from '@/components/cards'
import { SetCard } from '@/components/gear'
import { ServersBlock } from '@/components/server-status'
import { WikeloTrackBox } from '@/components/wikelo-track-box'
import { Zone3D } from '@/components/zone-3d'
import { ShipSheet, shipParts } from '@/components/ship-sheet'
import { partOfId } from '@/lib/dashboard/kinds'
import { zone } from '@/lib/contested/zones'
import { isWide, type DashBlock } from '@/lib/dashboard/model'
import {
  CATEGORY_LABEL,
  commodity,
  contestedGrid,
  contractImage,
  datedEvents,
  gearSet,
  ore,
  promos,
  rewardItem,
  rewardShip,
  ship,
  shipImage,
  ships,
  trade,
  wikeloContract,
  wikeloFrench,
} from '@/lib/data'
import { fleetCatalog, fleetShips, shipPrices } from '@/lib/fleet/catalog'
import { deals } from '@/lib/ccu/model'
import { promoShip } from '@/lib/promos/match'
import { statusOf } from '@/lib/promos/track'
import { promoView, sortPromos } from '@/lib/promos/board'
import { distinct, planRoutes } from '@/lib/trade/plan'
import { nb, num, RARITY_GEAR } from '@/lib/ui'
import { gameName } from '@/lib/game-name'
import { ExecHangarBlock, TimerBlock, TimersMineBlock } from '@/components/timers'
import { timerDef } from '@/lib/timers/catalog'
import { RefiningBlock } from '@/components/mining-calc/block'
import { calcData } from '@/lib/mining/calc-data'
import { CcuMineBlock, CcuOwnedBlock, FleetBlock, WikeloMineBlock } from './client-blocks'
import { Feature, Row, Rows } from './parts'
import { DealsScene, EventsScene, OreScene, PriceScene, PromosScene, RoutesScene } from './scenes'
import { MyOrgs } from '@/components/orgs/my-orgs'
import { shipUrlSlug } from '@/lib/ships/url'
import { t } from '@/i18n/runtime'

interface DrawnBlock {
  title: string
  // the page it comes from (« Tout voir »)
  href: string | null
  node: ReactNode
}

// `b.c` is the compact version; each kind decides what its gist is
export function drawBlock(b: DashBlock, now: Date): DrawnBlock | null {
  const full = isWide(b)
  const compact = Boolean(b.c)
  switch (b.kind) {
    case 'events': {
      const all = datedEvents(now)
      const live = all.filter((e) => e.status === 'live')
      // live first, then the next ones
      const list = [...live, ...all.filter((e) => e.status !== 'live')]
      return {
        title: live.length ? (list.length > live.length ? t('Événements en cours et à venir') : t('Événements en cours')) : t('Prochains événements'),
        href: '/events',
        node: <EventsScene list={list} now={now} compact={compact} />,
      }
    }
    case 'servers':
      return {
        title: t('État des serveurs'),
        href: 'https://status.robertsspaceindustries.com',
        node: <ServersBlock />,
      }
    case 'wikelo-mine': {
      const cat = fleetCatalog()
      return {
        title: t('Mes contrats Wikelo'),
        href: '/wikelo/inventory',
        node: <WikeloMineBlock contracts={cat.contracts} items={cat.items} compact={compact} />,
      }
    }
    case 'wikelo': {
      const c = b.id ? wikeloContract(b.id) : undefined
      if (!c) return null
      return {
        title: t(wikeloFrench(c)?.title ?? c.name),
        href: `/wikelo/${c.id}`,
        node: (
          <div className="dwk">
            {compact ? null : (
              <Feature
                href={`/wikelo/${c.id}`}
                image={contractImage(c)}
                icon="i-bookmark"
                kicker={t(CATEGORY_LABEL[c.category])}
                title={rewardShip(c)?.name ?? gameName(rewardItem(c)?.name ?? c.rewards[0]?.name ?? c.name, rewardItem(c)?.nameFr)}
                sub={nb(c.orders.length, 'objet à rapporter', 'objets à rapporter')}
              />
            )}
            <div className="dwk-side">
              {compact ? null : <Ingredients c={c} max={full ? 16 : 8} />}
              <WikeloTrackBox id={c.id} orders={c.orders.map((o) => ({ id: o.id, quantity: o.quantity, unit: o.unit }))} />
            </div>
          </div>
        ),
      }
    }
    case 'ore': {
      const o = b.id ? ore(b.id) : undefined
      if (!o) return null
      const m = o.methods[0]
      const spots = o.spots.filter((s) => s.method === m)
      const refined = o.tradeRefined ? commodity(o.tradeRefined) : undefined
      const best = refined?.sell.length ? refined.sell.reduce((a, x) => (x.price > a.price ? x : a)) : null
      return {
        title: t('Où miner : {name}', { name: o.name }),
        href: `/minerals/${o.slug}`,
        node: <OreScene ore={o} spots={spots} best={best} limit={compact ? 3 : full ? 14 : 7} />,
      }
    }
    case 'commodity': {
      const c = b.id ? commodity(b.id) : undefined
      if (!c) return null
      return {
        title: t('Prix : {name}', { name: c.name }),
        href: `/trade/${c.slug}`,
        node: <PriceScene slug={c.slug} name={c.name} buy={c.buy} sell={c.sell} limit={compact ? 1 : full ? 5 : 3} compact={compact} />,
      }
    }
    case 'routes': {
      const s = b.id ? ship(b.id) : undefined
      if (!s?.cargo) return null
      const routes = distinct(planRoutes(trade().commodities, { hold: s.cargo, legalOnly: true }).sort((a, x) => x.perMinute - a.perMinute)).slice(
        0,
        compact ? 3 : full ? 6 : 4,
      )
      return {
        title: t('Routes : {name} ({cargo} SCU)', { name: s.name, cargo: num(s.cargo) }),
        href: '/routes',
        node: <RoutesScene routes={routes} />,
      }
    }
    case 'zone': {
      const z = b.id ? zone(b.id) : null
      const grid = z ? contestedGrid(z.slug) : undefined
      if (!z || !grid) return null
      return {
        title: t('Plan : {name}', { name: z.name }),
        href: `/contested-zones/${z.slug}`,
        node: (
          <>
            {compact ? null : (
              <p className="dash-line">
                <span className="chip mini chip--violet">
                  {z.boards.length ? t('Cartes mères {boards}', { boards: z.boards.join(' · ') }) : t('Cartes rouges')}
                </span>
                {z.needs.slice(0, 2).map((n) => (
                  <span key={n} className="chip mini">
                    {t(n)}
                  </span>
                ))}
              </p>
            )}
            <div className="dash-zone">
              <Zone3D grid={grid} levels={z.levels} markers={z.markers} fill />
            </div>
          </>
        ),
      }
    }
    case 'ship': {
      const { slug, part } = partOfId(b.id ?? '')
      const s = ship(slug)
      if (!s) return null
      // the old « fiche en bref » card, before the blocks per part; also for a part the sheet no longer has
      if (!part || !shipParts(s).some((x) => x.id === part))
        return {
          title: s.name,
          href: `/ships/${shipUrlSlug(s.slug)}`,
          node: (
            <div className="dash-cards dash-cards--one">
              <ShipCard s={s} />
            </div>
          ),
        }
      const p = shipParts(s).find((x) => x.id === part)
      if (!p) return null
      return {
        title: `${s.name} · ${p.label}`,
        href: `/ships/${shipUrlSlug(s.slug)}`,
        node: (
          <div className="dash-ship" data-part={part}>
            <ShipSheet s={s} only={[part]} />
          </div>
        ),
      }
    }
    case 'refining':
      return {
        title: t('Mes raffinages'),
        href: '/mining/calculator#my-refining',
        node: <RefiningBlock ores={calcData().ores} full={full} compact={compact} />,
      }
    case 'timers-mine':
      return { title: t('Mes chronos'), href: '/timers', node: <TimersMineBlock full={full} compact={compact} /> }
    case 'exec-hangar':
      return { title: t('Hangar exécutif'), href: '/timers#hangar', node: <ExecHangarBlock compact={compact} /> }
    case 'timer': {
      // a site timer by its name; the player's own (« u-… ») is named in their browser
      if (!b.id || (!b.id.startsWith('u-') && !timerDef(b.id))) return null
      return {
        title: t(timerDef(b.id)?.name ?? 'Mon minuteur'),
        href: b.id.startsWith('u-') ? '/timers#mes-minuteurs' : '/timers',
        node: <TimerBlock id={b.id} compact={compact} />,
      }
    }
    case 'orgs':
      return { title: t('Mes organisations'), href: '/orgs', node: <MyOrgs compact={compact} /> }
    case 'fleet':
      return { title: t('Ma flotte'), href: '/fleet', node: <FleetBlock ships={fleetShips({ concepts: true })} full={full} compact={compact} /> }
    case 'ccu-mine': {
      const slim = fleetShips({ concepts: true }).map((x) => ({ slug: x.slug, name: x.name, image: x.image }))
      return { title: t('Mes chaînes CCU'), href: '/ccu-chains', node: <CcuMineBlock ships={slim} prices={shipPrices()} compact={compact} /> }
    }
    case 'ccu-owned': {
      const slim = fleetShips({ concepts: true }).map((x) => ({ slug: x.slug, name: x.name, image: x.image }))
      return { title: t('Mes upgrades CCU'), href: '/ccu-chains', node: <CcuOwnedBlock ships={slim} prices={shipPrices()} full={full} compact={compact} /> }
    }
    case 'ccu-deals': {
      const by = new Map(fleetShips({ concepts: true }).map((x) => [x.slug, x]))
      const top = deals(shipPrices())
        .sort((a, x) => x.off - a.off || a.slug.localeCompare(x.slug))
        .slice(0, compact ? 4 : full ? 8 : 5)
        .map((d) => ({ ...d, name: by.get(d.slug)?.name ?? d.slug, image: by.get(d.slug)?.image ?? null }))
      return { title: t('Upgrades Warbond en vente'), href: '/ccu-chains', node: <DealsScene list={top} compact={compact} /> }
    }
    case 'promos':
    case 'promos-new': {
      const list = ships()
      const live = promos().promos.filter((p) => statusOf(p) === 'live')
      const views = live.map((p) => {
        const sh = promoShip(p, list)
        return promoView(p, sh ? { slug: sh.slug, image: shipImage(sh) } : null, now)
      })
      const top = sortPromos(views, b.kind === 'promos' ? 'deal' : 'new').slice(0, compact ? 4 : full ? 8 : 5)
      const title = b.kind === 'promos' ? t('Meilleures promos du moment') : t('Nouvelles promos')
      if (!top.length) return { title, href: '/trade/promos', node: <p className="muted dash-empty-line">{t('Aucune promotion en cours pour le moment.')}</p> }
      return {
        title,
        href: '/trade/promos',
        node: <PromosScene list={top} total={live.length} warbond={live.filter((p) => p.warbond).length} compact={compact} />,
      }
    }
    case 'set': {
      const st = b.id ? gearSet(b.id) : undefined
      if (!st) return null
      const prices = st.items.flatMap((i) => i.shops.map((x) => x.price))
      return {
        title: st.family,
        href: `/gear/set/${st.slug}`,
        node: compact ? (
          <Rows>
            <Row
              href={`/gear/set/${st.slug}`}
              image={st.image}
              icon={st.kind === 'weapon' ? 'i-target' : 'i-helmet'}
              name={[st.kind === 'weapon' ? t('Arme') : t('Armure'), t(RARITY_GEAR[st.rarity ?? '']?.label)].filter(Boolean).join(' · ')}
              sub={st.loot ? t(st.loot) : `${nb(st.items.length, 'version')}${st.manufacturer ? ` · ${st.manufacturer}` : ''}`}
              fig={prices.length ? num(Math.min(...prices)) : null}
              unit={prices.length ? 'aUEC' : null}
            />
          </Rows>
        ) : (
          <div className="dash-cards dash-cards--one">
            <SetCard s={st} />
          </div>
        ),
      }
    }
  }
  return null
}
