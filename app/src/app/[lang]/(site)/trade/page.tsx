import { CommodityCard, CommodityThumb, CommodityTile, SHELVES, family, shelfOf } from '@/components/commodity'
import { MoreLink } from '@/components/link'
import { DataTable } from '@/components/data-table'
import { ActiveFilters, FilterPanel } from '@/components/filters'
import { ToneLegend } from '@/components/tone-legend'
import { ListSplit } from '@/components/list-split'
import { namesFr, trade } from '@/lib/data'
import { facets } from '@/lib/filters/facets'
import type { TableColumn, TableRow } from '@/lib/table/types'
import type { TradeCommodity } from '@/lib/trade/types'
import { nb, num, pageLink } from '@/lib/ui'
import { staticMeta } from '@/lib/static-meta'
import { LEGAL_LOOK, systemLook } from '@/lib/filter-looks'
import { t } from '@/i18n/runtime'
import { initLang } from '@/i18n/server'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Marchandises Star Citizen : prix d’achat et de vente'),
  description: t('Prix d’achat et de vente de toutes les marchandises de Star Citizen par terminal, avec les lieux de minage et de récolte.'),
  path: '/trade',
}))

// columns of the "lines" view
const COLUMNS: TableColumn[] = [
  { key: 'name', label: 'Marchandise' },
  { key: 'kind', label: 'Type', minor: true },
  { key: 'buy', label: 'Achat', numeric: true, hint: 'aUEC par SCU, au terminal le moins cher' },
  { key: 'buyAt', label: 'Où acheter', minor: true, wrap: true },
  { key: 'sell', label: 'Vente', numeric: true, hint: 'aUEC par SCU, au terminal qui paie le mieux' },
  { key: 'sellAt', label: 'Où revendre', minor: true, wrap: true },
  { key: 'margin', label: 'Marge / SCU', numeric: true, hint: 'Meilleure vente moins meilleur achat, en aUEC' },
  { key: 'illegal', label: 'Légalité', minor: true },
]

function row(c: TradeCommodity, label: (n: string) => string): TableRow {
  const b = c.buy[0]
  const s = c.sell[0]
  const margin = b && s ? s.price - b.price : null
  return {
    key: c.slug,
    href: `/trade/${c.slug}`,
    thumb: <CommodityThumb c={c} size={30} />,
    cells: {
      name: { v: t(label(c.name)) },
      kind: { v: t(family(c.kind).label) },
      buy: { v: b?.price ?? null, t: b ? num(b.price) : '—' },
      buyAt: { v: b ? `${b.place} · ${b.system}` : null },
      sell: { v: s?.price ?? null, t: s ? num(s.price) : '—', tone: s ? 'green' : undefined },
      sellAt: { v: s ? `${s.place} · ${s.system}` : null },
      margin: {
        v: margin,
        t: margin == null ? '—' : `${margin > 0 ? '+' : ''}${num(margin)}`,
        tone: margin == null ? undefined : margin > 0 ? 'green' : 'red',
      },
      illegal: c.illegal ? { v: 1, t: t('Illégal'), tone: 'red' } : { v: 0, t: t('Légal'), tone: 'muted' },
    },
  }
}

const SORTS: Record<string, { label: string; key: (c: TradeCommodity) => number }> = {
  margin: { label: 'Meilleure marge', key: (c) => (c.buy[0] && c.sell[0] ? c.sell[0].price - c.buy[0].price : -Infinity) },
  sell: { label: 'Prix de vente', key: (c) => c.sell[0]?.price ?? -Infinity },
  buy: { label: 'Moins cher à l’achat', key: (c) => -(c.buy[0]?.price ?? Infinity) },
}

const STATUS: Record<string, { label: string; test: (c: TradeCommodity) => boolean }> = {
  legal: { label: 'Légal', test: (c) => !c.illegal },
  illegal: { label: 'Illégal', test: (c) => c.illegal },
}

export default async function TradePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kind?: string; status?: string; sys?: string; sort?: string; view?: string }>
}) {
  await initLang()
  const sp = await searchParams
  const { commodities } = trade()
  const fr = namesFr()
  const label = (n: string) => fr[n] ?? n
  const q = (sp.q ?? '').trim().toLowerCase()
  // ship ammunition clutters the list and has its own shops
  const base = commodities.filter((c) => !/^ship-(ammunition|decoy|noise)/.test(c.slug))
  const kind = SHELVES.some((x) => x.id === sp.kind) ? sp.kind : undefined
  const status = sp.status && STATUS[sp.status] ? sp.status : undefined
  const where = (c: TradeCommodity) => [...c.buy, ...c.sell].map((x) => x.system)
  const systems = [...new Set(base.flatMap(where))].sort()
  const sys = sp.sys && systems.includes(sp.sys) ? sp.sys : undefined
  const sort = sp.sort && SORTS[sp.sort] ? sp.sort : undefined
  // each chip counts what it would show with the rest of the selection
  const f = facets(base, {
    q: q && ((c) => c.name.toLowerCase().includes(q) || label(c.name).toLowerCase().includes(q) || c.code.toLowerCase() === q),
    kind: kind && ((c) => shelfOf(c.kind) === kind),
    status: status && STATUS[status].test,
    sys: sys && ((c) => where(c).includes(sys)),
  })
  const count = f.count
  const bySys = f.tally('sys', where)
  const list = f.list
  if (sort) list.sort((a, b) => SORTS[sort].key(b) - SORTS[sort].key(a))
  const lines = sp.view === 'table'
  const tiles = sp.view === 'compact'
  const params = { q: sp.q, kind, status, sys, sort, view: sp.view }
  const link = pageLink('/trade', params)
  const filters = [
    ...(kind ? [{ label: t(SHELVES.find((x) => x.id === kind)!.label), href: link({ kind: undefined }) }] : []),
    ...(status ? [{ label: t(STATUS[status].label), href: link({ status: undefined }) }] : []),
    ...(sys ? [{ label: sys, href: link({ sys: undefined }) }] : []),
    ...(sort ? [{ label: t('Tri : {sort}', { sort: t(SORTS[sort].label) }), href: link({ sort: undefined }) }] : []),
  ]

  return (
    <>
      <PageHead eyebrow={t('Économie')} title={t('Marchandises')}>
        <p className="more-links">
          <MoreLink href="/routes">{t('Routes commerciales')}</MoreLink>
          <MoreLink href="/trade/promos">{t('Promotions de la boutique')}</MoreLink>
        </p>
      </PageHead>

      <section>
        <ListSplit
          side={
            <FilterPanel
              action="/trade"
              keep={params}
              q={sp.q}
              placeholder={t('Laranite, Quantainium, AGRI…')}
              label={t('Rechercher une marchandise')}
              active={filters.length}
              groups={[
                {
                  title: t('Catégorie'),
                  icon: 'i-box',
                  chips: SHELVES.filter((x) => f.any((c) => shelfOf(c.kind) === x.id)).map((x) => ({
                    id: x.id,
                    label: t(x.label),
                    href: link({ kind: kind === x.id ? undefined : x.id }),
                    on: kind === x.id,
                    n: count('kind', (c) => shelfOf(c.kind) === x.id),
                  })),
                },
                {
                  title: t('Légalité'),
                  icon: 'i-shield',
                  chips: Object.entries(STATUS).map(([id, x]) => ({
                    id,
                    label: t(x.label),
                    href: link({ status: status === id ? undefined : id }),
                    on: status === id,
                    n: count('status', x.test),
                    look: LEGAL_LOOK[id],
                  })),
                },
                {
                  title: t('Système'),
                  icon: 'i-orbit',
                  chips: systems.map((name) => ({
                    id: name,
                    label: name,
                    href: link({ sys: sys === name ? undefined : name }),
                    on: sys === name,
                    n: bySys.get(name) ?? 0,
                    look: systemLook(name),
                  })),
                },
                {
                  title: t('Trier par'),
                  icon: 'i-filter',
                  chips: Object.entries(SORTS).map(([id, x]) => ({
                    id,
                    label: t(x.label),
                    href: link({ sort: sort === id ? undefined : id }),
                    on: sort === id,
                  })),
                },
              ]}
              note={t('Système : la marchandise s’y achète ou s’y revend dans au moins un terminal.')}
            />
          }
        >
          <ActiveFilters
            count={nb(list.length, 'marchandise')}
            active={[...(q ? [{ label: `« ${sp.q!.trim()} »`, href: link({ q: undefined }) }] : []), ...filters]}
            clear={sp.view ? `/trade?view=${sp.view}` : '/trade'}
            compact
          />
          {lines ? (
            <DataTable
              columns={COLUMNS.map((c) => ({ ...c, label: t(c.label), hint: c.hint && t(c.hint) }))}
              rows={list.map((c) => row(c, label))}
              icon="i-box"
            />
          ) : tiles ? (
            <>
              <ToneLegend
                label={t('Couleurs des familles')}
                items={SHELVES.map((x) => ({
                  id: x.id,
                  label: x.label,
                  tone: x.tone,
                  href: link({ kind: kind === x.id ? undefined : x.id }),
                  on: kind === x.id,
                  n: count('kind', (c) => shelfOf(c.kind) === x.id),
                }))}
              />
              <div className="commo-tiles">
                {list.map((c) => (
                  <CommodityTile key={c.slug} c={c} />
                ))}
              </div>
            </>
          ) : (
            <div className="grid commo-grid">
              {list.map((c) => (
                <CommodityCard key={c.slug} c={c} />
              ))}
            </div>
          )}
        </ListSplit>
      </section>
    </>
  )
}
