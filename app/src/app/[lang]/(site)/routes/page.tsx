import { localePath } from '@/i18n/config'
import Link from '@/components/link'
import { CargoShipPicker } from '@/components/cargo-ship-picker'
import { CommodityThumb } from '@/components/commodity'
import { CargoHold } from '@/components/cargo-hold'
import { CrateTable, crateLimit } from '@/components/crates'
import { DataTable } from '@/components/data-table'
import { LinesMore } from '@/components/lines-more'
import { ActiveFilters, FilterPanel } from '@/components/filters'
import { ListSplit } from '@/components/list-split'
import { Icon } from '@/components/icon'
import { Pic } from '@/components/pic'
import { shipCargo, ships, trade } from '@/lib/data'
import { facets } from '@/lib/filters/facets'
import { holdCrateSizes, maxCrate } from '@/lib/ships/cargo'
import { pageLines } from '@/lib/table/sort'
import { distinct, planRoutes, routeKey, zones, type PlannedRoute } from '@/lib/trade/plan'
import { nb } from '@/lib/ui'
import { staticMeta } from '@/lib/static-meta'
import { PriceChartButton } from '@/components/price-chart-button'
import { terminalKey } from '@/lib/prices/history'
import { initLang } from '@/i18n/server'
import { intlLocale, t, currentLang } from '@/i18n/runtime'
import { LEGAL_LOOK } from '@/lib/filter-looks'
import { PageHead } from '@/components/page-head'
import '@/styles/page-routes.css'
import { shipUrlSlug } from '@/lib/ships/url'
import { BudgetField } from './budget-field'
import { RouteCard } from './route-card'
import { COLUMNS, row } from './route-rows'

export const generateMetadata = staticMeta(() => ({
  title: t('Routes commerciales Star Citizen : les plus rentables'),
  description: t(
    'Les routes commerciales de Star Citizen autour de toi : bénéfice par minute, trajet estimé, terminal d’achat et de revente, calculés sur les prix actuels.',
  ),
  path: '/routes',
}))

const SORTS = [
  { key: undefined, label: 'aUEC / minute' },
  { key: 'profit', label: 'Bénéfice' },
  { key: 'pct', label: 'Marge %' },
]

// longest loop to fly, in minutes
const MAXES = [20, 30, 45]

const DEFAULT_SHIP = 'drak-cutlass-black'

export default async function RoutesPage({
  searchParams,
}: {
  searchParams: Promise<{
    sys?: string
    at?: string
    hold?: string
    ship?: string
    q?: string
    sort?: string
    legal?: string
    auto?: string
    easy?: string
    budget?: string
    max?: string
    view?: string
    order?: string
    n?: string
  }>
}) {
  await initLang()
  const sp = await searchParams
  // « sans galère » (easy=1) became two explicit switches: automatic loading, legal goods
  const auto = sp.auto === '1' || sp.easy === '1' ? '1' : undefined
  const legal = sp.legal === '1' || sp.easy === '1' ? '1' : undefined
  const { commodities, fetched } = trade()
  const byslug = new Map(commodities.map((c) => [c.slug, c]))
  // price history of a route's terminal, only when no other terminal of the commodity shares its key
  const chartOf = (r: PlannedRoute, side: 'buy' | 'sell') => {
    const spot = side === 'buy' ? r.from : r.to
    const c = byslug.get(r.slug)
    if (!c) return null
    const key = terminalKey(r.slug, side, spot.terminal, spot.place)
    if ((side === 'buy' ? c.buy : c.sell).filter((s) => terminalKey(r.slug, side, s.terminal, s.place) === key).length !== 1) return null
    return (
      <PriceChartButton
        kind="terminal"
        id={key}
        title={t(r.commodity)}
        sub={t(side === 'buy' ? 'Achat à {terminal}' : 'Vente à {terminal}', {
          terminal: spot.place !== spot.terminal ? `${spot.terminal} (${spot.place})` : spot.terminal,
        })}
      />
    )
  }
  const haulers = ships()
    .filter((s) => s.kind === 'ship' && (s.cargo ?? 0) >= 2)
    .map((s) => ({
      slug: s.slug,
      name: s.name,
      cargo: s.cargo as number,
      image: s.images[0] ?? null,
      buy: s.buy,
      crates: shipCargo(s.slug),
      hold: s.hold ?? [],
    }))
    .sort((a, b) => a.cargo - b.cargo || a.name.localeCompare(b.name))
  const ship = haulers.find((s) => s.slug === sp.ship) ?? haulers.find((s) => s.slug === DEFAULT_SHIP) ?? haulers[0]
  const holdWhy = crateLimit(ship.hold, ship.crates)
  const topCrate = maxCrate(ship.crates)
  // old links carried a raw hold size
  const hold = !sp.ship && Number(sp.hold) > 0 ? Number(sp.hold) : ship.cargo
  const all = zones(commodities)
  const systems = [...new Set(all.map((z) => z.system))].sort()
  const zone = all.find((z) => z.key === sp.at) ?? null
  const sys = zone?.system ?? sp.sys
  const sort = SORTS.find((o) => o.key === sp.sort)?.key
  const budget = Number(sp.budget) > 0 ? Math.round(Number(sp.budget)) : undefined
  const max = MAXES.find((n) => n === Number(sp.max))
  const lines = sp.view === 'table'
  const planned = planRoutes(commodities, { hold, budget, system: sys, zone, query: sp.q }).sort((a, b) =>
    sort === 'pct' ? b.marginPct - a.marginPct : sort === 'profit' ? b.profit - a.profit : b.perMinute - a.perMinute,
  )
  // each chip counts the routes it would show with the rest of the selection
  const f = facets(planned, { auto: auto && ((r) => r.auto), legal: legal && ((r) => !r.illegal), max: max && ((r) => r.minutes <= max) }, routeKey)
  // cards: the best 60, lines: every route to compare
  const ranked = distinct(f.list)
  const list = lines ? ranked : ranked.slice(0, 60)
  const link = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams(
      Object.entries({
        sys,
        at: sp.at,
        ship: sp.ship,
        q: sp.q,
        sort,
        legal,
        auto,
        max: max ? String(max) : undefined,
        budget: sp.budget,
        view: sp.view,
        order: lines ? sp.order : undefined,
        ...p,
      }).filter((e): e is [string, string] => Boolean(e[1])),
    )
    return `/routes${u.size ? `?${u}` : ''}`
  }
  // the sort has its own switch, so no pill
  const filters = [
    ...(auto ? [{ label: t('Chargement auto'), href: link({ auto: undefined }) }] : []),
    ...(legal ? [{ label: t('Légal'), href: link({ legal: undefined }) }] : []),
    ...(max ? [{ label: t('{max} min max', { max }), href: link({ max: undefined }) }] : []),
  ]
  const base = link({ ship: undefined }).replace(/^\/routes\??/, '')

  const departure = zone ? zone.label : sys ? t('Tout {sys}', { sys }) : t('Partout')
  const departureHint = zone ? [zone.hint, zone.system].filter(Boolean).join(' · ') : sys ? t('sans trajet d’approche') : t('tous les systèmes')
  const keep = {
    sys,
    at: sp.at,
    ship: sp.ship,
    q: sp.q,
    sort,
    legal,
    auto,
    max: max ? String(max) : undefined,
    budget: sp.budget,
    view: sp.view,
    order: lines ? sp.order : undefined,
  }
  // the lines view is sorted and paged on the server
  const table = lines
    ? pageLines(
        list.map((r) => {
          const c = byslug.get(r.slug)
          return { ...row(r, hold, fetched), thumb: c ? <CommodityThumb c={c} size={30} /> : undefined }
        }),
        COLUMNS,
        sp,
        { key: sort === 'pct' ? 'pct' : sort === 'profit' ? 'profit' : 'perMinute', dir: 'desc' },
      )
    : null
  const hidden = (omit: string) => Object.entries(keep).map(([k, v]) => (v && k !== omit ? <input key={k} type="hidden" name={k} value={v} /> : null))

  return (
    <>
      <PageHead eyebrow={t('Économie')} title={t('Routes commerciales')} />

      <ListSplit
        side={
          <>
            {/* each field shows its value and opens a small panel; a choice reloads and folds it */}
            <section className="rs-setup" aria-label={t('Ta boucle')}>
              <details className="rs-field" name="route-setup" key={`dep-${sys}-${sp.at}`}>
                <summary>
                  <span className="rs-ico">
                    <Icon name="i-orbit" size={18} />
                  </span>
                  <span className="rs-text">
                    <span className="rs-label">{t('Départ')}</span>
                    <b>{departure}</b>
                    <small>{departureHint}</small>
                  </span>
                  <Icon name="i-chevron" size={12} className="rs-caret" />
                </summary>
                <div className="rs-pop rs-pop--cols">
                  <Link href={link({ sys: undefined, at: undefined })} className={`chip${!sys ? ' chip--cyan' : ''}`}>
                    {t('Partout')}
                  </Link>
                  {systems.map((name) => (
                    <div key={name} className="rs-group">
                      <Link href={link({ sys: name, at: undefined })} className={`rs-group-head${sys === name && !zone ? ' is-on' : ''}`}>
                        {t('Tout {sys}', { sys: name })}
                      </Link>
                      <div className="chips">
                        {all
                          .filter((z) => z.system === name)
                          .map((z) => (
                            <Link
                              key={z.key}
                              href={link({ sys: name, at: z.key })}
                              className={`chip${z.key === zone?.key ? ' chip--cyan' : ''}`}
                              title={z.hint ?? undefined}
                            >
                              {z.label}
                              {z.hint ? <small> · {z.hint}</small> : null}
                            </Link>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              </details>

              <details className="rs-field" name="route-setup" key={`ship-${sp.ship}-${sp.hold}`}>
                <summary>
                  <span className="rs-ico rs-ico--pic">
                    <Pic src={ship.image} alt="" icon="i-ship" width={56} />
                  </span>
                  <span className="rs-text">
                    <span className="rs-label">{t('Vaisseau')}</span>
                    <b>{sp.ship || !sp.hold ? ship.name : t('Soute personnalisée')}</b>
                    <small>
                      {hold.toLocaleString(intlLocale())} SCU{sp.ship ? '' : sp.hold ? ` · ${t('ancien lien')}` : ` · ${t('par défaut')}`}
                    </small>
                  </span>
                  <Icon name="i-chevron" size={12} className="rs-caret" />
                </summary>
                <div className="rs-pop rs-pop--wide">
                  <CargoShipPicker
                    ships={haulers.map(({ slug, name, cargo, crates, image }) => ({ slug, name, cargo, image, crates: crates?.sizes }))}
                    selected={sp.ship ?? null}
                    base={base}
                  />
                  {ship.hold.length || ship.crates ? (
                    <div className="rs-crates">
                      <div className="rs-crates-head">
                        <span className="eyebrow">{t('Soute du {name}', { name: ship.name })}</span>
                        <Link href={`/ships/${shipUrlSlug(ship.slug)}#hold`} className="rs-crates-link">
                          {t('Fiche du vaisseau')} →
                        </Link>
                        <Link href="/cargo" className="rs-crates-link">
                          {t('Gérer ma cargaison')} →
                        </Link>
                      </div>
                      {/* same 3D hold as the ship page, filled with the crates it takes */}
                      {ship.hold.length ? (
                        <CargoHold hold={ship.hold} sizes={holdCrateSizes(ship.hold, ship.crates)}>
                          {holdWhy ? (
                            <p className={`hold-why${topCrate === 32 ? ' hold-why--ok' : ''}`}>
                              <Icon name={topCrate === 32 ? 'i-check' : 'i-alert'} size={15} />
                              {holdWhy}
                            </p>
                          ) : null}
                        </CargoHold>
                      ) : ship.crates ? (
                        <CrateTable c={ship.crates} compact />
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </details>

              <BudgetField key={`bud-${sp.budget}`} budget={budget} link={link} hidden={hidden} />
            </section>

            <FilterPanel
              action={localePath(currentLang(), '/routes')}
              keep={keep}
              q={sp.q}
              placeholder={t('Marchandise ou lieu…')}
              label={t('Chercher une marchandise ou un lieu')}
              active={filters.length}
              groups={[
                {
                  title: t('Terminaux et légalité'),
                  icon: 'i-shield',
                  chips: [
                    {
                      id: 'auto',
                      label: t('Chargement auto'),
                      href: link({ auto: auto ? undefined : '1' }),
                      on: Boolean(auto),
                      n: f.count(null, (r) => r.auto),
                      look: { icon: 'i-route', color: '#ee8d45' },
                    },
                    {
                      id: 'legal',
                      label: t('Légal uniquement'),
                      href: link({ legal: legal ? undefined : '1' }),
                      on: Boolean(legal),
                      n: f.count(null, (r) => !r.illegal),
                      look: LEGAL_LOOK.legal,
                    },
                  ],
                },
                {
                  title: t('Durée du trajet'),
                  icon: 'i-clock',
                  chips: MAXES.map((n) => ({
                    id: String(n),
                    label: t('{max} min max', { max: n }),
                    href: link({ max: max === n ? undefined : String(n) }),
                    on: max === n,
                    n: f.count('max', (r) => r.minutes <= n),
                  })),
                },
              ]}
              note={t(
                'Chargement auto : achat et revente dans des terminaux qui chargent et déchargent ta soute tout seuls (stations et villes). Légal : pas de risque au scan.',
              )}
            />
          </>
        }
      >
        <ActiveFilters
          count={!lines && ranked.length > list.length ? t('{n} routes, les {k} meilleures', { n: ranked.length, k: list.length }) : nb(list.length, 'route')}
          active={[...(sp.q?.trim() ? [{ label: `« ${sp.q.trim()} »`, href: link({ q: undefined }) }] : []), ...filters]}
          clear={link({ q: undefined, auto: undefined, legal: undefined, max: undefined, order: undefined })}
          tools={
            <span className="vs rt-sort" role="group" aria-label={t('Trier par')}>
              {SORTS.map((o) => (
                <Link
                  key={o.label}
                  href={link({ sort: o.key, order: undefined })}
                  className={sort === o.key ? 'is-on' : ''}
                  aria-current={sort === o.key ? 'true' : undefined}
                  scroll={false}
                >
                  {t(o.label)}
                </Link>
              ))}
            </span>
          }
        />

        {lines ? (
          <>
            <DataTable
              columns={COLUMNS.map((c) => ({ ...c, label: t(c.label), hint: t(c.hint) ?? undefined }))}
              rows={table!.rows}
              sort={table!.sort}
              paged={{ base: link({ order: undefined }), n: table!.n }}
              icon="i-box"
            />
            <LinesMore base={link({ order: undefined })} shown={table!.rows.length} total={table!.total} sort={table!.sort} />
          </>
        ) : (
          <div className="grid grid--wide rt-grid">
            {list.map((r, i) => (
              <RouteCard
                key={`${r.slug}-${r.from.place}-${r.to.place}`}
                r={r}
                c={byslug.get(r.slug)}
                best={i === 0}
                hold={hold}
                budget={budget}
                sort={sort}
                zone={zone}
                fetched={fetched}
                chartOf={chartOf}
              />
            ))}
          </div>
        )}
        {!list.length ? <p className="muted">{t('Aucune route pour ces filtres.')}</p> : null}
      </ListSplit>
    </>
  )
}
