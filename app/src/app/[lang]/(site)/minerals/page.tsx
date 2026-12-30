import { Upcoming5 } from '@/components/alpha5'
import { ToneLegend } from '@/components/tone-legend'
import Link from '@/components/link'
import { DataTable } from '@/components/data-table'
import { OreCard, OrePic } from '@/components/mining'
import { OreTile } from '@/components/ore-tile'
import { OreTable3D } from '@/components/ore-table-3d'
import { ActiveFilters, FilterPanel } from '@/components/filters'
import { ListSplit } from '@/components/list-split'
import { commodity, mining, oreIcon, oreImage } from '@/lib/data'
import { facets } from '@/lib/filters/facets'
import type { Ore } from '@/lib/mining/types'
import type { TableColumn, TableRow, Tone } from '@/lib/table/types'
import { METHOD_LABEL, RARITY_ORE, nb, num, pageLink } from '@/lib/ui'
import { staticMeta } from '@/lib/static-meta'
import { METHOD_LOOK, systemLook } from '@/lib/filter-looks'
import { initLang } from '@/i18n/server'
import { msg, t } from '@/i18n/runtime'
import { PageHead } from '@/components/page-head'
import '@/styles/page-minerais.css'

export const generateMetadata = staticMeta(() => ({
  title: t('Minerais Star Citizen : où miner et quoi raffiner'),
  description: t('Tous les minerais de Star Citizen : rareté, lieux de minage avec probabilités, méthodes, instabilité, résistance et raffineries.'),
  path: '/minerals',
}))

// columns of the "lines" view
const COLUMNS: TableColumn[] = [
  { key: 'name', label: msg('Minerai') },
  { key: 'rarity', label: msg('Rareté') },
  { key: 'methods', label: msg('Méthodes'), minor: true, wrap: true },
  { key: 'resistance', label: msg('Résistance'), numeric: true, hint: msg('Plus elle est haute, plus le rocher est dur à fracturer') },
  { key: 'instability', label: msg('Instabilité'), numeric: true, hint: msg('Plus elle est haute, plus la jauge de charge s’agite') },
  { key: 'signature', label: msg('Scan'), numeric: true, minor: true, hint: msg('Signature au scanner pour une roche') },
  { key: 'price', label: msg('Vente'), numeric: true, hint: msg('aUEC par SCU une fois raffiné (ou brut s’il se vend tel quel), au meilleur terminal') },
  { key: 'spots', label: msg('Lieux'), numeric: true, hint: msg('Nombre de lieux où on le trouve') },
  { key: 'systems', label: msg('Systèmes'), minor: true, wrap: true },
]

// rarest first when sorted up
const RANK = ['legendary', 'epic', 'rare', 'uncommon', 'common', 'gem']
const RARITY_TONE: Record<string, Tone> = { legendary: 'amber', epic: 'violet', rare: 'blue', uncommon: 'green', common: 'muted', gem: 'red' }

// best terminal for the refined material, or for the raw ore when it sells as is
const bestSale = (o: Ore) => (o.tradeRefined ? commodity(o.tradeRefined) : undefined)?.sell[0] ?? (o.tradeRaw ? commodity(o.tradeRaw) : undefined)?.sell[0]

const SORTS: Record<string, { label: string; key: (o: Ore) => number }> = {
  price: { label: msg('Prix de vente'), key: (o) => bestSale(o)?.price ?? -Infinity },
  easy: { label: msg('Plus facile à casser'), key: (o) => -o.resistance },
  rare: { label: msg('Plus rare'), key: (o) => -RANK.indexOf(o.rarity) },
}

// the game's code of the refined material, else of the raw ore, else the name's first letters
const codeOf = (o: Ore) =>
  (o.tradeRefined ? commodity(o.tradeRefined) : undefined)?.code ?? (o.tradeRaw ? commodity(o.tradeRaw) : undefined)?.code ?? o.nameEn.slice(0, 4).toUpperCase()

function row(o: Ore): TableRow {
  const sale = bestSale(o)
  const systems = [...new Set(o.spots.map((s) => s.system))].sort()
  const res = Math.round(o.resistance * 100)
  return {
    key: o.slug,
    href: `/minerals/${o.slug}`,
    thumb: <OrePic o={o} src={oreImage(o.slug)} icon={oreIcon(o)} size={30} />,
    cells: {
      name: { v: t(o.name) },

      rarity: { v: RANK.indexOf(o.rarity), t: t(RARITY_ORE[o.rarity]?.label ?? o.rarity), tone: RARITY_TONE[o.rarity] },
      methods: { v: o.methods.map((m) => t(METHOD_LABEL[m])).join(', ') || null },
      resistance: { v: res, t: `${res} %` },
      instability: { v: o.instability, t: num(o.instability) },
      signature: {
        v: o.signature && o.methods.includes('ship') ? o.signature : null,
        t: o.signature && o.methods.includes('ship') ? num(o.signature) : '—',
      },
      price: { v: sale?.price ?? null, t: sale ? num(sale.price) : '—', tone: sale ? 'green' : undefined },
      spots: { v: o.spots.length, t: String(o.spots.length) },
      systems: { v: systems.join(', ') || null },
    },
  }
}

export default async function OresPage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string; q?: string; rar?: string; sys?: string; sort?: string; view?: string }>
}) {
  await initLang()
  const sp = await searchParams
  const { ores } = mining()
  const m = sp.m && METHOD_LABEL[sp.m] ? sp.m : undefined
  const rar = sp.rar && RARITY_ORE[sp.rar] ? sp.rar : undefined
  const q = (sp.q ?? '').trim().toLowerCase()
  const systems = [...new Set(ores.flatMap((o) => o.spots.map((s) => s.system)))].sort()
  const sys = sp.sys && systems.includes(sp.sys) ? sp.sys : undefined
  const sort = sp.sort && SORTS[sp.sort] ? sp.sort : undefined
  const lines = sp.view === 'table'
  const tiles = sp.view === 'compact'
  const three = sp.view === '3d'
  // each chip counts what it would show with the rest of the selection
  const f = facets(ores, {
    q: q && ((o) => o.name.toLowerCase().includes(q) || o.nameEn.toLowerCase().includes(q) || o.spots.some((s) => s.location.toLowerCase().includes(q))),
    m: m && ((o) => o.methods.includes(m as never)),
    rar: rar && ((o) => o.rarity === rar),
    sys: sys && ((o) => o.spots.some((s) => s.system === sys)),
  })
  const count = f.count
  const list = f.list
  if (sort) list.sort((a, b) => SORTS[sort].key(b) - SORTS[sort].key(a))
  const params = { m, q: sp.q, rar, sys, sort, view: sp.view }
  const link = pageLink('/minerals', params)
  const filters = [
    ...(m ? [{ label: t(METHOD_LABEL[m]), href: link({ m: undefined }) }] : []),
    ...(rar ? [{ label: t(RARITY_ORE[rar].label), href: link({ rar: undefined }) }] : []),
    ...(sys ? [{ label: sys, href: link({ sys: undefined }) }] : []),
    ...(sort ? [{ label: t('Tri : {sort}', { sort: t(SORTS[sort].label) }), href: link({ sort: undefined }) }] : []),
  ]
  return (
    <>
      <PageHead eyebrow={t('Économie')} title={t('Minerais')}>
        <p style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          <Link className="chip" href="/guides/mining">
            {t('Guide du minage')}
          </Link>
          <Link className="chip" href="/mining/gear">
            {t('Matériel de minage')}
          </Link>
          <Link className="chip" href="/mining/calculator">
            {t('Calculateur de minage')}
          </Link>
        </p>
      </PageHead>
      <Upcoming5 spot="minerals" />

      <ListSplit
        side={
          <FilterPanel
            action="/minerals"
            keep={params}
            q={sp.q}
            placeholder={t('Minerai ou lieu : quantainium, Daymar, Aaron Halo…')}
            label={t('Rechercher un minerai ou un lieu')}
            active={filters.length}
            groups={[
              {
                title: t('Méthode'),
                icon: 'i-pick',
                chips: Object.entries(METHOD_LABEL)
                  .filter(([k]) => f.any((o) => o.methods.includes(k as never)))
                  .map(([k, v]) => ({
                    id: k,
                    label: t(v),
                    href: link({ m: m === k ? undefined : k }),
                    on: m === k,
                    n: count('m', (o) => o.methods.includes(k as never)),
                    look: METHOD_LOOK[k],
                  })),
              },
              {
                title: t('Rareté'),
                icon: 'i-gem',
                chips: RANK.filter((r) => f.any((o) => o.rarity === r)).map((r) => ({
                  id: r,
                  label: t(RARITY_ORE[r].label),
                  href: link({ rar: rar === r ? undefined : r }),
                  on: rar === r,
                  n: count('rar', (o) => o.rarity === r),
                  look: { icon: 'i-gem', color: RARITY_ORE[r].color },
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
                  n: count('sys', (o) => o.spots.some((s) => s.system === name)),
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
          />
        }
      >
        <ActiveFilters
          count={nb(list.length, 'minerai')}
          active={[...(q ? [{ label: `« ${sp.q!.trim()} »`, href: link({ q: undefined }) }] : []), ...filters]}
          clear={sp.view ? `/minerals?view=${sp.view}` : '/minerals'}
          compact
          three
        />
        {lines ? (
          <DataTable columns={COLUMNS.map((c) => ({ ...c, label: t(c.label), hint: c.hint && t(c.hint) }))} rows={list.map(row)} icon="i-hex" />
        ) : tiles ? (
          <>
            <ToneLegend
              label={t('Couleurs des raretés')}
              items={RANK.filter((r) => RARITY_ORE[r]).map((r) => ({
                id: r,
                label: RARITY_ORE[r].label,
                tone: RARITY_ORE[r].token,
                href: link({ rar: rar === r ? undefined : r }),
                on: rar === r,
                n: count('rar', (o) => o.rarity === r),
              }))}
            />
            <div className="commo-tiles">
              {list.map((o) => (
                <OreTile key={o.slug} o={o} code={codeOf(o)} price={bestSale(o)?.price ?? null} />
              ))}
            </div>
          </>
        ) : three ? (
          <OreTable3D
            bars={list.map((o) => ({
              slug: o.slug,
              name: t(o.name),
              code: codeOf(o),
              rarity: o.rarity,
              color: RARITY_ORE[o.rarity]?.color ?? '#94a3b8',
              price: bestSale(o)?.price ?? null,
              resistance: Math.round(o.resistance * 100),
              instability: o.instability,
            }))}
            rows={RANK.filter((r) => RARITY_ORE[r]).map((r) => ({ id: r, label: t(RARITY_ORE[r].label), color: RARITY_ORE[r].color }))}
          >
            <div className="commo-tiles">
              {list.map((o) => (
                <OreTile key={o.slug} o={o} code={codeOf(o)} price={bestSale(o)?.price ?? null} />
              ))}
            </div>
          </OreTable3D>
        ) : (
          <div className="grid">
            {list.map((o) => (
              <OreCard key={o.slug} o={o} image={oreImage(o.slug)} icon={oreIcon(o)} />
            ))}
          </div>
        )}
      </ListSplit>
    </>
  )
}
