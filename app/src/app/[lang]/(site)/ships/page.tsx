import { SearchInput } from '@/components/search-input'
import Link from '@/components/link'
import { ShipCard, StatLegend } from '@/components/cards'
import { DataTable } from '@/components/data-table'
import { LinesMore } from '@/components/lines-more'
import { ActiveFilters, FilterLink, Pager } from '@/components/filters'
import { ListSplit } from '@/components/list-split'
import { Icon, type IconName } from '@/components/icon'
import { SizeBars } from '@/components/tags'
import { conceptShips, shipCargo, ships, type Ship } from '@/lib/data'
import { isConcept } from '@/lib/ships/concepts'
import { facets } from '@/lib/filters/facets'
import { maxCrate, type CrateSize } from '@/lib/ships/cargo'
import { carries } from '@/lib/ships/carry'
import { pageLines } from '@/lib/table/sort'
import type { TableColumn, TableRow } from '@/lib/table/types'
import { SIZES, career, careerStyle, compact, nb, num, pageLink } from '@/lib/ui'
import { staticMeta } from '@/lib/static-meta'
import { refFor } from '@/lib/compare/build'
import { shipUrlSlug } from '@/lib/ships/url'
import { initLang } from '@/i18n/server'
import { currentLang, intlLocale, msg, t } from '@/i18n/runtime'
import { localePath } from '@/i18n/config'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Vaisseaux Star Citizen : stats, armement et prix'),
  description: t('Tous les vaisseaux et véhicules de Star Citizen en français : DPS, bouclier, cargo, vitesses, armement et prix d’achat en jeu.'),
  path: '/ships',
}))

const PAGE = 36
const SORTS: Record<string, { label: string; key: (s: Ship) => number }> = {
  dps: { label: msg('Puissance de feu'), key: (s) => (s.dps.pilot ?? 0) + (s.dps.turret ?? 0) },
  shield: { label: msg('Bouclier'), key: (s) => s.shield?.hp ?? 0 },
  hull: { label: msg('Coque'), key: (s) => s.hull ?? 0 },
  speed: { label: msg('Vitesse'), key: (s) => s.speed?.scm ?? 0 },
  cargo: { label: msg('Cargo'), key: (s) => s.cargo ?? 0 },
  price: { label: msg('Moins cher'), key: (s) => -(s.buy[0]?.price ?? Infinity) },
  crate: { label: msg('Grosses caisses'), key: (s) => maxCrate(shipCargo(s.slug)) ?? 0 },
  storage: { label: msg('Stockage perso'), key: (s) => s.storage ?? 0 },
  quantum: { label: msg('Saut quantique'), key: (s) => s.quantum?.speed ?? 0 },
  stealth: { label: msg('Discrétion'), key: (s) => (s.kind === 'ship' && s.signature?.em ? -s.signature.em : -1e12) },
  claim: { label: msg('Réclamation rapide'), key: (s) => -(s.insurance?.claim || 1e9) },
}

// grouped as they appear in the panel
const FLAGS: { group: string; icon: IconName; items: { id: string; label: string; vars?: { c: number }; short?: string; test: (s: Ship) => boolean }[] }[] = [
  {
    group: msg('Vie à bord'),
    icon: 'i-shield',
    items: [
      { id: 'beds', label: msg('Couchettes'), test: (s) => (s.features?.beds ?? 0) > 0 },
      { id: 'med', label: msg('Lit médical'), test: (s) => (s.features?.medicalBeds ?? 0) > 0 || Boolean(s.features?.medical) },
      { id: 'med2', label: msg('Soins T2 ou mieux'), test: (s) => s.features?.medical === 'T1' || s.features?.medical === 'T2' },
      { id: 'respawn', label: msg('Réapparition à bord (T1)'), test: (s) => s.features?.medical === 'T1' },
      { id: 'racks', label: msg('Râtelier d’armes'), test: (s) => Boolean(s.features?.racks) },
      { id: 'locker', label: msg('Stockage perso ≥ 5 SCU'), test: (s) => (s.storage ?? 0) >= 5e6 },
      { id: 'crew', label: msg('Jouable en équipage'), test: (s) => (s.crew.max ?? 1) > 1 },
    ],
  },
  {
    group: msg('Survie et assurance'),
    icon: 'i-clock',
    items: [
      { id: 'eject', label: msg('Siège éjectable'), test: (s) => (s.features?.ejection ?? 0) > 0 },
      { id: 'pods', label: msg('Capsules de sauvetage'), test: (s) => (s.features?.pods ?? 0) > 0 },
      { id: 'claim', label: msg('Réclamation en 5 min ou moins'), test: (s) => (s.insurance?.claim ?? Infinity) <= 5 },
    ],
  },
  {
    group: msg('Embarque'),
    icon: 'i-ship',
    items: [
      { id: 'roc', label: msg('Un ROC'), test: (s) => carries(s.slug, 'roc') },
      { id: 'ursa', label: msg('Un Ursa'), test: (s) => carries(s.slug, 'ursa') },
      { id: 'nova', label: msg('Un char Nova'), test: (s) => carries(s.slug, 'nova') },
      { id: 'hangar', label: msg('Un petit vaisseau (hangar)'), test: (s) => Boolean(s.features?.hangar) },
      { id: 'cargo', label: msg('Du fret (soute)'), test: (s) => (s.cargo ?? 0) > 0 },
    ],
  },
  {
    group: msg('Caisses acceptées'),
    icon: 'i-box',
    items: [2, 4, 8, 16, 24, 32].map((c) => ({
      id: `crate${c}`,
      label: msg('Caisses de {c} SCU'),
      vars: { c },
      short: `${c} SCU`,
      test: (s: Ship) => Boolean(shipCargo(s.slug)?.sizes.includes(c as CrateSize)),
    })),
  },
  {
    group: msg('Où l’avoir'),
    icon: 'i-coins',
    items: [
      { id: 'buy', label: msg('Achetable en jeu'), test: (s) => s.buy.length > 0 },
      { id: 'rent', label: msg('Louable'), test: (s) => s.rent.length > 0 },
      { id: 'wikelo', label: msg('Spécial Wikelo'), test: (s) => s.wikelo },
    ],
  },
  {
    group: msg('Type'),
    icon: 'i-hex',
    items: [
      { id: 'ship', label: msg('Vaisseaux'), test: (s) => s.kind === 'ship' },
      { id: 'ground', label: msg('Véhicules terrestres'), test: (s) => s.kind !== 'ship' },
      { id: 'concept', label: msg('En concept'), test: isConcept },
    ],
  },
]
const ALL_FLAGS = FLAGS.flatMap((g) => g.items)

// columns of the "lines" view
const COLUMNS: TableColumn[] = [
  { key: 'name', label: msg('Vaisseau') },
  { key: 'role', label: msg('Rôle'), minor: true, wrap: true },
  { key: 'size', label: msg('Taille'), numeric: true },
  { key: 'crew', label: msg('Équipage'), numeric: true, minor: true },
  { key: 'dps', label: 'DPS', numeric: true, hint: msg('Dégâts par seconde du pilote et des tourelles') },
  { key: 'shield', label: msg('Bouclier'), numeric: true },
  { key: 'hull', label: msg('Coque'), numeric: true, minor: true },
  { key: 'scm', label: msg('Vitesse'), numeric: true, hint: msg('Vitesse de croisière (m/s)') },
  { key: 'cargo', label: msg('Cargo'), numeric: true, hint: 'SCU' },
  { key: 'crate', label: msg('Caisse max'), numeric: true, minor: true, hint: msg('La plus grosse caisse que la soute accepte (SCU)') },
  { key: 'claim', label: msg('Réclamation'), numeric: true, minor: true, hint: msg('Délai de réclamation d’assurance (minutes)') },
  { key: 'price', label: msg('Prix en jeu'), numeric: true, hint: msg('aUEC, boutique la moins chère') },
]

function crewCell(s: Ship) {
  const seats = [s.crew.min, s.crew.max].filter((n): n is number => Boolean(n)).sort((a, b) => a - b)
  if (!seats.length) return { v: null }
  const [lo, hi] = [seats[0], seats[seats.length - 1]]
  return { v: hi, t: lo === hi ? String(hi) : `${lo}–${hi}` }
}

function row(s: Ship): TableRow {
  const dps = (s.dps.pilot ?? 0) + (s.dps.turret ?? 0)
  const price = s.buy[0]?.price ?? null
  const crate = maxCrate(shipCargo(s.slug))
  return {
    key: s.slug,
    href: `/ships/${shipUrlSlug(s.slug)}`,
    compare: refFor('ship', s.slug),
    image: s.images[0] ?? null,
    cells: {
      name: { v: s.name },
      role: {
        v: [career(s.career), t(s.role)].filter(Boolean).join(' · ') || null,
        t: t(s.role) ?? '',
        tag: s.career ? { label: career(s.career) ?? s.career, ...careerStyle(s.career) } : undefined,
      },
      size: { v: s.size, t: s.size ? t(SIZES[s.size]) : '—', tag: s.size ? { bars: s.size } : undefined },
      crew: crewCell(s),
      dps: { v: dps || null, t: dps ? compact(dps) : '—' },
      shield: { v: s.shield?.hp ?? null, t: compact(s.shield?.hp) },
      hull: { v: s.hull, t: compact(s.hull) },
      scm: { v: s.speed?.scm ?? null, t: s.speed?.scm ? num(s.speed.scm) : '—' },
      cargo: { v: s.cargo || null, t: s.cargo ? num(s.cargo) : '—' },
      crate: { v: crate, t: crate ? `${crate} SCU` : '—' },
      claim: { v: s.insurance?.claim || null, t: s.insurance?.claim ? `${num(s.insurance.claim, 1)} min` : '—' },
      price: {
        v: price,
        t: price ? `${compact(price)} aUEC` : isConcept(s) ? t('Concept') : s.wikelo ? 'Wikelo' : t('Non vendu'),
        tone: price || isConcept(s) ? 'amber' : 'muted',
      },
    },
  }
}

export default async function ShipsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await initLang()
  const sp = await searchParams
  const all = [...ships(), ...conceptShips()]
  const q = (sp.q ?? '').trim().toLowerCase()
  const job = sp.career
  const maker = sp.maker
  const size = Number(sp.size) || 0
  const flags = (sp.f ?? '').split(',').filter((f) => ALL_FLAGS.some((x) => x.id === f))
  // older links used kind=ground|buy|wikelo|ship
  if (sp.kind && ALL_FLAGS.some((x) => x.id === sp.kind) && !flags.includes(sp.kind)) flags.push(sp.kind)
  const sort = SORTS[sp.sort ?? ''] ? sp.sort! : ''
  const page = Math.max(1, Number(sp.page) || 1)

  const careers = Object.entries(all.reduce<Record<string, number>>((a, s) => (s.career ? ((a[s.career] = (a[s.career] ?? 0) + 1), a) : a), {})).sort(
    (a, b) => b[1] - a[1],
  )
  const makers = Object.entries(
    all.reduce<Record<string, number>>((a, s) => (s.manufacturer ? ((a[s.manufacturer] = (a[s.manufacturer] ?? 0) + 1), a) : a), {}),
  ).sort((a, b) => a[0].localeCompare(b[0], intlLocale()))

  // each chip counts what it would show with the rest of the selection
  const f = facets(all, {
    q: q && ((s) => s.name.toLowerCase().includes(q) || (s.role ?? '').toLowerCase().includes(q) || s.nameEn.toLowerCase().includes(q)),
    career: job && ((s) => s.career === job),
    maker: maker && ((s) => s.manufacturer === maker),
    size: size && ((s) => s.size === size),
    ...Object.fromEntries(flags.map((id) => [`f:${id}`, ALL_FLAGS.find((x) => x.id === id)!.test])),
  })
  const byCareer = f.tally('career', (s) => s.career)
  const byMaker = f.tally('maker', (s) => s.manufacturer)
  const bySize = f.tally('size', (s) => s.size)
  let list = f.list
  list = sort
    ? list.sort((a, b) => SORTS[sort].key(b) - SORTS[sort].key(a))
    : // pictures first, a gallery of grey boxes is no fun; what cannot be flown yet after what can
      list.sort((a, b) => Number(isConcept(a)) - Number(isConcept(b)) || Number(b.images.length > 0) - Number(a.images.length > 0))
  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const shown = list.slice((page - 1) * PAGE, page * PAGE)

  const lines = sp.view === 'table'
  const params = {
    q: sp.q,
    career: job,
    maker,
    size: sp.size,
    f: flags.join(',') || undefined,
    sort: sp.sort,
    view: sp.view,
    order: lines ? sp.order : undefined,
  }
  const link = pageLink('/ships', params)
  // the lines view is sorted and paged on the server
  const columns = COLUMNS.map((c) => ({ ...c, label: t(c.label), hint: c.hint && t(c.hint) }))
  const table = lines ? pageLines(list.map(row), columns, sp) : null
  const flagLabel = (x: (typeof ALL_FLAGS)[number]) => t(x.label, x.vars)
  const toggle = (id: string) => link({ f: (flags.includes(id) ? flags.filter((f) => f !== id) : [...flags, id]).join(',') || undefined, page: undefined })

  const rare = careers.filter(([c, n]) => n < 3 && c !== job)
  const roleChip = ([c]: [string, number]) => {
    const st = careerStyle(c)
    return (
      <FilterLink
        key={c}
        href={link({ career: job === c ? undefined : c, page: undefined })}
        on={job === c}
        n={byCareer.get(c) ?? 0}
        className="sf-chip--tag"
        style={{ '--tag': st.color }}
      >
        <Icon name={st.icon as IconName} size={13} />
        {career(c)}
      </FilterLink>
    )
  }

  const active: { label: string; href: string }[] = [
    ...(job ? [{ label: career(job) ?? job, href: link({ career: undefined, page: undefined }) }] : []),
    ...(size ? [{ label: t(SIZES[size]), href: link({ size: undefined, page: undefined }) }] : []),
    ...(maker ? [{ label: maker, href: link({ maker: undefined, page: undefined }) }] : []),
    ...flags.map((f) => ({ label: flagLabel(ALL_FLAGS.find((x) => x.id === f)!), href: toggle(f) })),
    ...(sort ? [{ label: t('Tri : {sort}', { sort: t(SORTS[sort].label) }), href: link({ sort: undefined, order: undefined, page: undefined }) }] : []),
  ]

  return (
    <>
      <PageHead eyebrow={t('Hangar')} title={t('Vaisseaux')} />

      <ListSplit
        side={
          <div className="sf">
            <form className="sf-search" action={localePath(currentLang(), '/ships')}>
              {Object.entries({ ...params, q: undefined }).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
              <Icon name="i-search" size={16} />
              <SearchInput name="q" defaultValue={sp.q} placeholder={t('Nom ou rôle : Cutlass, chasseur, minage…')} aria-label={t('Rechercher un vaisseau')} />
            </form>

            <details className="sf-panel">
              <summary>
                <Icon name="i-filter" size={16} />
                {t('Filtres')}
                {active.length ? <span className="sf-count">{active.length}</span> : null}
              </summary>
              <div className="sf-body">
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-target" size={13} />
                    {t('Rôle')}
                  </p>
                  <div className="sf-chips">{careers.filter(([c, n]) => n >= 3 || c === job).map(roleChip)}</div>
                  {/* one-off roles stay out of the way */}
                  {rare.length ? (
                    <details className="sf-rare">
                      <summary>
                        {t('{n} autres rôles', { n: rare.length })} <Icon name="i-chevron" size={12} />
                      </summary>
                      <div className="sf-chips">{rare.map(roleChip)}</div>
                    </details>
                  ) : null}
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-grid" size={13} />
                    {t('Taille')}
                  </p>
                  <div className="sf-chips">
                    {SIZES.slice(1).map((label, i) => (
                      <FilterLink
                        key={label}
                        href={link({ size: size === i + 1 ? undefined : String(i + 1), page: undefined })}
                        on={size === i + 1}
                        n={bySize.get(String(i + 1)) ?? 0}
                      >
                        <SizeBars n={i + 1} />
                        {t(label)}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                {FLAGS.map((g) => (
                  <div key={g.group} className="sf-group">
                    <p className="sf-title">
                      <Icon name={g.icon} size={13} />
                      {t(g.group)}
                    </p>
                    <div className="sf-chips">
                      {/* switches no ship has are left out; those the other filters rule out are dimmed */}
                      {g.items
                        .filter((x) => flags.includes(x.id) || f.any(x.test))
                        .map((x) => (
                          <FilterLink key={x.id} href={toggle(x.id)} on={flags.includes(x.id)} n={f.count(null, x.test)}>
                            {flags.includes(x.id) ? <Icon name="i-check" size={13} /> : null}
                            {x.short ?? flagLabel(x)}
                          </FilterLink>
                        ))}
                    </div>
                  </div>
                ))}
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-filter" size={13} />
                    {t('Trier par')}
                  </p>
                  <div className="sf-chips">
                    {Object.entries(SORTS).map(([k, v]) => (
                      <Link key={k} href={link({ sort: sort === k ? undefined : k, order: undefined, page: undefined })} className={sort === k ? 'is-on' : ''}>
                        {t(v.label)}
                      </Link>
                    ))}
                  </div>
                </div>
                {/* the long tail, folded until a maker is picked */}
                <details className="sf-more" open={Boolean(maker)}>
                  <summary>
                    <Icon name="i-bookmark" size={13} />
                    {t('Constructeur')}
                    <span className="sf-more-val">{maker ?? t('{n} au choix', { n: makers.length })}</span>
                    <Icon name="i-chevron" size={13} />
                  </summary>
                  <div className="sf-chips sf-chips--makers">
                    {makers.map(([m]) => (
                      <FilterLink key={m} href={link({ maker: maker === m ? undefined : m, page: undefined })} on={maker === m} n={byMaker.get(m) ?? 0}>
                        {m}
                      </FilterLink>
                    ))}
                  </div>
                </details>
              </div>
            </details>
          </div>
        }
      >
        <ActiveFilters count={nb(list.length, 'vaisseau', 'vaisseaux')} active={active} clear="/ships" tools={lines ? null : <StatLegend />} />

        {lines ? (
          <>
            <DataTable columns={columns} rows={table!.rows} sort={table!.sort} paged={{ base: link({ order: undefined }), n: table!.n }} icon="i-ship" />
            <LinesMore base={link({ order: undefined })} shown={table!.rows.length} total={table!.total} sort={table!.sort} />
          </>
        ) : (
          <div className="grid">
            {shown.map((s, i) => (
              <ShipCard key={s.slug} s={s} priority={i < 3} />
            ))}
          </div>
        )}
        {!list.length ? <p className="muted">{t('Aucun vaisseau ne coche tous ces critères.')}</p> : null}
        {pages > 1 && !lines ? <Pager page={page} pages={pages} href={(n) => link({ page: String(n) })} /> : null}
      </ListSplit>
    </>
  )
}
