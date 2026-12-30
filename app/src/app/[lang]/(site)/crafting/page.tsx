import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { BlueprintCard, KIND_LABEL, MaterialDot, SHELF, STARTER, craftTime, howToGet, type CardBlueprint } from '@/components/crafting'
import { OwnedTabs } from '@/components/blueprint-owned'
import { BlueprintImport } from '@/components/blueprint-import'
import { MyBlueprints } from '@/components/my-blueprints'
import { DataTable } from '@/components/data-table'
import { LinesMore } from '@/components/lines-more'
import { ActiveFilters, FilterPanel, Pager } from '@/components/filters'
import { ListSplit } from '@/components/list-split'
import { crafting } from '@/lib/data'
import { facets } from '@/lib/filters/facets'
import { totals } from '@/lib/crafting/quantity'
import type { Blueprint, CraftMaterial } from '@/lib/crafting/types'
import { pageLines } from '@/lib/table/sort'
import type { TableColumn, TableRow } from '@/lib/table/types'
import { nb, num } from '@/lib/ui'
import { sizeLook } from '@/lib/filter-looks'
import { gameName } from '@/lib/game-name'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Fabrication Star Citizen : tous les plans et matériaux'),
  description: t(
    'Tous les plans de fabrication de Star Citizen en français : matériaux, temps, contrats qui donnent chaque plan et où trouver les ressources.',
  ),
  path: '/crafting',
}))

const PAGE = 48
// columns of the "lines" view
const columns = (): TableColumn[] => [
  { key: 'name', label: t('Plan') },
  { key: 'kind', label: t('Type'), minor: true },
  { key: 'get', label: t('Obtention'), numeric: true, hint: t('Nombre de contrats qui donnent le plan') },
  { key: 'time', label: t('Durée'), numeric: true, hint: t('Temps de fabrication') },
  { key: 'mats', label: t('Matériaux'), numeric: true, hint: t('Nombre de matériaux de la recette') },
  { key: 'scu', label: 'SCU', numeric: true, minor: true, hint: t('Matériaux en vrac, en SCU ; les gemmes et pièces comptées à l’unité sont à part') },
  { key: 'maker', label: t('Fabricant'), minor: true, wrap: true },
  { key: 'list', label: t('Composition'), minor: true, wrap: true },
]

// some recipes carry a placeholder instead of a maker
const makerOf = (b: Blueprint) => (b.manufacturer && !/placeholder/i.test(b.manufacturer) ? b.manufacturer : null)

function row(b: Blueprint, mats: Map<string, CraftMaterial>): TableRow {
  const { scu, pieces } = totals(b.costs)
  const names = [...new Set(b.costs.map((c) => t(mats.get(c.material)?.nameFr ?? c.material)))]
  const get = howToGet(b)
  return {
    key: b.slug,
    href: `/crafting/${b.slug}`,
    image: b.image,
    cells: {
      name: { v: gameName(b.name, b.nameFr) },
      kind: { v: `${t(KIND_LABEL[b.kind])}${b.size ? ` · T${b.size}` : ''}` },
      maker: { v: makerOf(b) },
      time: { v: b.seconds, t: craftTime(b.seconds) },
      mats: { v: names.length },
      scu: {
        v: scu || null,
        t: [scu ? num(scu, 2) : null, pieces ? nb(pieces, 'pièce') : null].filter(Boolean).join(' + ') || '—',
      },
      list: { v: names.join(', ') || null },
      get: { v: b.missionCount, t: t(get.label), tone: b.missionCount || get.tone === 'green' ? 'green' : get.tone === 'violet' ? 'violet' : 'muted' },
    },
  }
}

// sent to the browser for the « Mes plans » tab
const card = (b: Blueprint): CardBlueprint => ({
  slug: b.slug,
  name: b.name,
  nameFr: b.nameFr,
  kind: b.kind,
  size: b.size,
  seconds: b.seconds,
  image: b.image,
  missionCount: b.missionCount,
  rep: b.rep,
  baseOf: b.baseOf,
  costs: b.costs.map((c) => ({ slot: c.slot, material: c.material })),
})

// get=1 (older links) means any known source
const GET: Record<string, { label: string; test: (b: Blueprint) => boolean }> = {
  '1': { label: 'Plan disponible en jeu', test: (b) => b.missionCount > 0 || Boolean(b.baseOf) },
  contract: { label: 'Par contrat', test: (b) => b.missionCount > 0 },
  rep: { label: 'Par réputation', test: (b) => Boolean(b.rep) },
}

export default async function CraftingPage({
  searchParams,
}: {
  searchParams: Promise<{
    cat?: string
    q?: string
    mat?: string
    get?: string
    size?: string
    maker?: string
    page?: string
    view?: string
    order?: string
    n?: string
    plans?: string
  }>
}) {
  await initLang()
  const sp = await searchParams
  const { blueprints, materials } = crafting()
  const mats = new Map(materials.map((m) => [m.slug, m]))
  const shelf = SHELF.find((s) => s.id === sp.cat)
  const q = (sp.q ?? '').trim().toLowerCase()
  const get = sp.get && GET[sp.get] ? sp.get : undefined
  const sizes = [...new Set(blueprints.map((b) => b.size).filter((n): n is number => Boolean(n)))].sort((a, b) => a - b)
  const size = sizes.find((n) => n === Number(sp.size))
  const makers = [...new Set(blueprints.map(makerOf).filter((m): m is string => Boolean(m)))].sort((a, b) => a.localeCompare(b))
  const maker = sp.maker && makers.includes(sp.maker) ? sp.maker : undefined
  const mat = sp.mat && mats.has(sp.mat) ? sp.mat : undefined
  // each chip counts what it would show with the rest of the selection
  const f = facets(blueprints, {
    q: q && ((b) => b.name.toLowerCase().includes(q) || (b.nameFr ?? '').toLowerCase().includes(q) || (b.manufacturer ?? '').toLowerCase().includes(q)),
    cat: shelf && ((b) => shelf.kinds.includes(b.kind)),
    mat: mat && ((b) => b.costs.some((c) => c.material === mat)),
    get: get && GET[get].test,
    size: size && ((b) => b.size === size),
    maker: maker && ((b) => makerOf(b) === maker),
  })
  const count = f.count
  const byMat = f.tally('mat', (b) => b.costs.map((c) => c.material))
  const byMaker = f.tally('maker', makerOf)
  const bySize = f.tally('size', (b) => b.size)
  const list = f.list
    // obtainable and pictured first, since a beginner wants what they can make
    .sort((a, b) => Number(Boolean(b.missionCount)) - Number(Boolean(a.missionCount)) || Number(Boolean(b.image)) - Number(Boolean(a.image)))
  // « Mes plans » are kept in the player's browser
  const mine = sp.plans === 'mine'
  const lines = sp.view === 'table' && !mine
  const page = Math.max(1, Number(sp.page) || 1)
  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const shown = list.slice((page - 1) * PAGE, page * PAGE)
  const link = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams(
      Object.entries({
        cat: shelf?.id,
        q: sp.q,
        mat,
        get,
        size: size ? String(size) : undefined,
        maker,
        view: sp.view,
        order: lines ? sp.order : undefined,
        plans: mine ? 'mine' : undefined,
        ...p,
      }).filter((e): e is [string, string] => Boolean(e[1])),
    )
    return `/crafting${u.size ? `?${u}` : ''}`
  }
  const topMats = [...materials].sort((a, b) => b.usedBy - a.usedBy)
  const keep = {
    cat: shelf?.id,
    mat,
    get,
    size: size ? String(size) : undefined,
    maker,
    view: sp.view,
    order: lines ? sp.order : undefined,
    plans: mine ? 'mine' : undefined,
  }
  // the lines view is sorted and paged on the server
  const table = lines
    ? pageLines(
        list.map((b) => row(b, mats)),
        columns(),
        sp,
      )
    : null
  const filters = [
    ...(shelf ? [{ label: t(shelf.label), href: link({ cat: undefined, page: undefined }) }] : []),
    ...(get ? [{ label: t(GET[get].label), href: link({ get: undefined, page: undefined }) }] : []),
    ...(size ? [{ label: t('Taille {n}', { n: size }), href: link({ size: undefined, page: undefined }) }] : []),
    ...(maker ? [{ label: maker, href: link({ maker: undefined, page: undefined }) }] : []),
    ...(mat ? [{ label: t(mats.get(mat)!.nameFr), href: link({ mat: undefined, page: undefined }) }] : []),
  ]

  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Fabrication')} title={t('Plans et fabrication')}>
        <div className="bp-head-actions">
          <BlueprintImport names={blueprints.map((b) => ({ slug: b.slug, name: b.name }))} starter={[...STARTER]} />
        </div>
      </PageHead>

      <OwnedTabs
        mine={mine}
        all={blueprints.length}
        allHref={link({ plans: undefined, page: undefined })}
        mineHref={link({ plans: 'mine', page: undefined, view: undefined, order: undefined, n: undefined })}
        starter={[...STARTER]}
      />

      <ListSplit
        side={
          <div style={{ marginTop: 26 }}>
            <FilterPanel
              action="/crafting"
              keep={keep}
              q={sp.q}
              placeholder={t('Objet ou fabricant : P4-AR, Pembroke, Behring…')}
              label={t('Rechercher un plan')}
              active={filters.length}
              groups={[
                {
                  title: t('Catégorie'),
                  icon: 'i-grid',
                  chips: SHELF.filter((x) => f.any((b) => x.kinds.includes(b.kind))).map((x) => ({
                    id: x.id,
                    label: t(x.label),
                    href: link({ cat: shelf?.id === x.id ? undefined : x.id, page: undefined }),
                    on: shelf?.id === x.id,
                    n: count('cat', (b) => x.kinds.includes(b.kind)),
                  })),
                },
                {
                  title: t('Obtention du plan'),
                  icon: 'i-bookmark',
                  chips: Object.entries(GET).map(([id, x]) => ({
                    id,
                    label: t(x.label),
                    href: link({ get: get === id ? undefined : id, page: undefined }),
                    on: get === id,
                    n: count('get', x.test),
                    look: {
                      icon: id === 'rep' ? 'i-shield' : id === 'contrat' ? 'i-bookmark' : 'i-check',
                      color: id === 'rep' ? '#a78bfa' : id === 'contrat' ? '#f2b84b' : '#4ade80',
                    },
                  })),
                },
                {
                  title: t('Taille'),
                  icon: 'i-grid',
                  chips: sizes.map((n) => ({
                    id: String(n),
                    label: `T${n}`,
                    href: link({ size: size === n ? undefined : String(n), page: undefined }),
                    on: size === n,
                    n: bySize.get(String(n)) ?? 0,
                    look: sizeLook(n),
                  })),
                },
                {
                  title: t('Matériau'),
                  icon: 'i-gem',
                  long: true,
                  chips: topMats
                    .filter((m) => f.any((b) => b.costs.some((c) => c.material === m.slug)))
                    .map((m) => ({
                      id: m.slug,
                      label: (
                        <>
                          <MaterialDot m={m} size={14} /> {t(m.nameFr)}
                        </>
                      ),
                      href: link({ mat: mat === m.slug ? undefined : m.slug, page: undefined }),
                      on: mat === m.slug,
                      n: byMat.get(m.slug) ?? 0,
                    })),
                },
                {
                  title: t('Fabricant'),
                  icon: 'i-wrench',
                  long: true,
                  chips: makers.map((m) => ({
                    id: m,
                    label: m,
                    href: link({ maker: maker === m ? undefined : m, page: undefined }),
                    on: maker === m,
                    n: byMaker.get(m) ?? 0,
                  })),
                },
              ]}
            />
          </div>
        }
      >
        <ActiveFilters
          count={mine ? '' : nb(list.length, 'plan')}
          active={[...(q ? [{ label: `« ${sp.q!.trim()} »`, href: link({ q: undefined, page: undefined }) }] : []), ...filters]}
          clear={mine ? '/crafting?plans=mine' : sp.view ? `/crafting?view=${sp.view}` : '/crafting'}
          noView={mine}
        />
        {mine ? (
          <MyBlueprints
            items={list.map(card)}
            materials={materials.filter((m) => list.some((b) => b.costs.some((c) => c.material === m.slug)))}
            total={blueprints.length}
            starter={[...STARTER]}
            filtered={Boolean(q || filters.length)}
          />
        ) : lines ? (
          <>
            <DataTable columns={columns()} rows={table!.rows} sort={table!.sort} paged={{ base: link({ order: undefined }), n: table!.n }} icon="i-box" />
            <LinesMore base={link({ order: undefined })} shown={table!.rows.length} total={table!.total} sort={table!.sort} />
          </>
        ) : (
          <div className="grid bp-grid">
            {shown.map((b) => (
              <BlueprintCard key={b.slug} b={b} materials={mats} />
            ))}
          </div>
        )}
        {pages > 1 && !lines && !mine ? <Pager page={page} pages={pages} href={(n) => link({ page: String(n) })} /> : null}
      </ListSplit>
    </>
  )
}
