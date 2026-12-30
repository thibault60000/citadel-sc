import Link from '@/components/link'
import { DataTable } from '@/components/data-table'
import { CompareCard } from '@/components/compare-buttons'
import { ActiveFilters, FilterPanel } from '@/components/filters'
import { ListSplit } from '@/components/list-split'
import { MiningArt } from '@/components/mining-art'
import { OreHold, podScale } from '@/components/ore-hold'
import { Pic } from '@/components/pic'
import { miningGear } from '@/lib/data'
import { shortGear } from '@/lib/links'
import {
  SIZE_HINT,
  fitsOn,
  gearEntries,
  gearIcon,
  kindLabel,
  minerWear,
  scuText,
  shortVehicle,
  statLines,
  type GearEntry,
  type WearEntry,
} from '@/lib/mining/gear'
import { facets } from '@/lib/filters/facets'
import { shownPower } from '@/lib/mining/obtain'
import type { TableCell, TableColumn, TableRow } from '@/lib/table/types'
import { microScu, nb, num, pageLink } from '@/lib/ui'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { intlLocale, t } from '@/i18n/runtime'
import { SOURCE_LOOK } from '@/lib/filter-looks'
import { refFor } from '@/lib/compare/build'
import { Section } from '@/components/section'
import { PageHead } from '@/components/page-head'
import '@/styles/cards.css'

export const generateMetadata = staticMeta(() => ({
  title: t('Matériel de minage Star Citizen : têtes, modules, cuves et gadgets'),
  description: t(
    'Toutes les têtes de minage, modules, gadgets, cuves à minerai et tenues de mineur de SC : stats expliquées simplement, prix, boutiques et vaisseaux compatibles.',
  ),
  path: '/mining/gear',
}))

// miner armour lives in the armour catalogue
type Shelf = GearEntry | WearEntry

const GROUPS: { id: string; title: string; hint: string; test: (e: Shelf) => boolean }[] = [
  { id: 'heads-s0', title: 'Têtes de minage S0', hint: SIZE_HINT[0], test: (e) => e.kind === 'laser' && e.it.size === 0 },
  { id: 'heads-s1', title: 'Têtes de minage S1', hint: SIZE_HINT[1], test: (e) => e.kind === 'laser' && e.it.size === 1 },
  { id: 'heads-s2', title: 'Têtes de minage S2', hint: SIZE_HINT[2], test: (e) => e.kind === 'laser' && e.it.size === 2 },
  {
    id: 'active-modules',
    title: 'Modules actifs',
    hint: 'À déclencher pendant le minage : un gros coup de pouce pour quelques secondes, avec un nombre de charges limité.',
    test: (e) => e.kind === 'module' && e.it.kind === 'active',
  },
  {
    id: 'passive-modules',
    title: 'Modules passifs',
    hint: 'Toujours actifs une fois montés sur la tête : ils changent son comportement en permanence.',
    test: (e) => e.kind === 'module' && e.it.kind === 'passive',
  },
  {
    id: 'gadgets',
    title: 'Gadgets',
    hint: 'Posés à la main sur le rocher : ils le rendent plus facile à casser pour tous les lasers qui le visent.',
    test: (e) => e.kind === 'gadget',
  },
  {
    id: 'pods',
    title: 'Cuves à minerai',
    hint: 'Les conteneurs que le rayon d’extraction remplit, accrochés au véhicule : leur nombre et leur taille font la soute à minerai.',
    test: (e) => e.kind === 'pod',
  },
  { id: 'tools', title: 'Outils à main', hint: 'Pour miner les gemmes à pied, sans vaisseau.', test: (e) => e.kind === 'tool' },
  {
    id: 'suits',
    title: 'Armures et sacs de mineur',
    hint: 'Les tenues que le jeu dit pensées pour les mineurs : protection, températures supportées et place pour les gemmes.',
    test: (e) => e.kind === 'wear',
  },
]

const stat = (e: Shelf, k: string) => (e.it as object as Record<string, number | null | undefined>)[k] ?? 0
const EFFECTS: Record<string, { label: string; test: (e: Shelf) => boolean }> = {
  resistance: { label: 'Baisse la résistance', test: (e) => stat(e, 'resistance') < 0 },
  instability: { label: 'Calme la jauge', test: (e) => stat(e, 'instability') < 0 },
  window: { label: 'Élargit la zone verte', test: (e) => stat(e, 'optimalWindow') > 0 },
  power: { label: 'Plus de puissance', test: (e) => e.kind !== 'laser' && stat(e, 'power') > 0 },
}

// one "lines" table per group; a column shows only when an item of the group fills it
const COLUMNS: TableColumn[] = [
  { key: 'name', label: 'Équipement' },
  { key: 'price', label: 'Prix', numeric: true, hint: 'aUEC, boutique la moins chère' },
  {
    key: 'power',
    label: 'Puissance',
    numeric: true,
    hint: 'Têtes : puissance à plein gaz, telle que l’affiche le jeu (les têtes S0 des véhicules au sol ont leur propre échelle). Modules : variation',
  },
  { key: 'extract', label: 'Extraction', numeric: true, minor: true, hint: 'Puissance du rayon d’extraction (débit en cSCU/s pour les têtes S0)' },
  { key: 'range', label: 'Portée', numeric: true, minor: true, hint: 'Portée idéale, en mètres' },
  { key: 'resistance', label: 'Résistance', numeric: true, hint: 'Résistance du rocher : plus bas, plus facile à casser' },
  { key: 'instability', label: 'Instabilité', numeric: true, hint: 'Agitation de la jauge : plus bas, plus calme' },
  { key: 'window', label: 'Zone verte', numeric: true, hint: 'Largeur de la zone verte : plus haut, plus facile' },
  { key: 'slots', label: 'Modules', numeric: true, hint: 'Emplacements de module de la tête' },
  { key: 'uses', label: 'Charges', numeric: true, hint: 'Utilisations × durée en secondes' },
  { key: 'rate', label: 'Vitesse', numeric: true, minor: true, hint: 'Vitesse de charge dans la zone verte' },
  { key: 'shatter', label: 'Fracture', numeric: true, minor: true, hint: 'Dégâts de fracture subis par le vaisseau' },
  { key: 'inert', label: 'Inerte', numeric: true, minor: true, hint: 'Matière sans valeur dans la soute' },
  { key: 'overcharge', label: 'Surcharge', numeric: true, minor: true, hint: 'Vitesse de remplissage de la zone rouge' },
  { key: 'cluster', label: 'Regroupement', numeric: true, minor: true, hint: 'Regroupement des fragments après la fracture' },
  { key: 'capacity', label: 'Capacité', numeric: true, hint: 'Minerai que contient une cuve' },
  { key: 'fits', label: 'Véhicules', wrap: true, hint: 'Véhicules dont les emplacements de cuve la prennent (★ : livrée d’origine)' },
  { key: 'protection', label: 'Protection', numeric: true, hint: 'Part des dégâts absorbée par l’armure' },
  { key: 'temp', label: 'Températures', numeric: true, hint: 'Plage de températures supportée, en °C' },
  { key: 'storage', label: 'Stockage', numeric: true, hint: 'Place pour les gemmes et l’équipement : torse, jambes et sac pour un set' },
  { key: 'maker', label: 'Fabricant', minor: true },
]

// green when it helps
function mod(v: number | null | undefined, better: 'lower' | 'higher'): TableCell {
  if (v == null || v === 0) return { v: null }
  const good = better === 'lower' ? v < 0 : v > 0
  return { v, t: `${v > 0 ? '+' : '−'}${Math.abs(v).toLocaleString(intlLocale(), { maximumFractionDigits: 1 })} %`, tone: good ? 'green' : 'red' }
}

const makerOf = (e: Shelf) => ('manufacturer' in e.it ? e.it.manufacturer : null)
const hrefOf = (e: Shelf) => (e.kind === 'wear' ? e.href : `/mining/gear/${e.slug}`)

function row(e: Shelf): TableRow {
  const rec = e.it as object as Record<string, number | null | undefined>
  const pick = (k: string) => rec[k] ?? null
  const laser = e.kind === 'laser' ? e.it : null
  const pod = e.kind === 'pod' ? e.it : null
  const wear = e.kind === 'wear' ? e : null
  // ground heads run on a tiny scale (0.8, 1): rounding would make them all equal
  const power = laser?.powerMax == null ? null : laser.size === 0 ? laser.powerMax : shownPower(laser)
  const vs = miningGear().vehicles
  const fits = pod?.vehicles
    .map((x) => `${shortVehicle(vs.find((v) => v.slug === x.slug)?.name ?? x.slug)}${x.stock ? ' ★' : ''}`)
    .filter((x, i, all) => all.indexOf(x) === i)
  return {
    key: e.slug,
    compare: e.kind === 'wear' ? null : refFor('mining', e.slug),
    href: hrefOf(e),
    image: e.it.image,
    cells: {
      name: { v: shortGear(e.name) },
      maker: { v: makerOf(e) },
      capacity: pod ? { v: pod.capacity, t: scuText(pod.capacity), tone: 'amber' } : { v: null },
      fits: fits?.length ? { v: fits.join(', ') } : { v: null },
      protection: wear?.protection != null ? { v: wear.protection, t: `${wear.protection} %` } : { v: null },
      temp:
        wear?.tempMin != null && wear.tempMax != null
          ? { v: wear.tempMax - wear.tempMin, t: t('{min} à {max} °C', { min: wear.tempMin, max: wear.tempMax }) }
          : { v: null },
      storage: wear?.storage ? { v: wear.storage, t: microScu(wear.storage) } : { v: null },
      // S0 heads: another scale and a flow, not comparable with the S1 and S2 numbers
      power: laser
        ? { v: power, t: laser.size === 0 && power != null ? t('{n} (échelle S0)', { n: num(power, 2) }) : num(power, 2) }
        : mod(pick('power'), 'higher'),
      extract: laser
        ? { v: laser.extractPower, t: laser.extractPower == null ? '—' : `${num(laser.extractPower, 2)}${laser.size === 0 ? ' cSCU/s' : ''}` }
        : mod(pick('extractPower'), 'higher'),
      range: { v: laser?.optimalRange ?? null, t: laser?.optimalRange != null ? `${num(laser.optimalRange)} m` : '—' },
      resistance: mod(pick('resistance'), 'lower'),
      instability: mod(pick('instability'), 'lower'),
      window: mod(pick('optimalWindow'), 'higher'),
      rate: mod(pick('optimalRate'), 'higher'),
      shatter: mod(pick('shatter'), 'lower'),
      inert: mod(pick('inert'), 'lower'),
      overcharge: mod(pick('overcharge'), 'lower'),
      cluster: mod(pick('cluster'), 'higher'),
      slots: { v: laser?.moduleSlots ?? null },
      uses: e.kind === 'module' && e.it.kind === 'active' ? { v: e.it.uses, t: `${e.it.uses ?? '?'} × ${e.it.duration ?? '?'} s` } : { v: null },
      price: e.it.price != null ? { v: e.it.price, t: `${num(e.it.price)} aUEC`, tone: 'amber' } : { v: null, t: t('Pas en boutique'), tone: 'muted' },
    },
  }
}

function GearTable({ list }: { list: Shelf[] }) {
  const rows = list.map(row)
  const columns = COLUMNS.map((c) => ({ ...c, label: t(c.label), hint: t(c.hint) ?? undefined })).filter(
    (c, i) => !i || rows.some((r) => r.cells[c.key]?.v != null),
  )
  const icon = list[0].kind === 'wear' ? 'i-hex' : gearIcon(list[0])
  return <DataTable columns={columns} rows={rows} icon={icon === 'i-helmet' ? 'i-hex' : icon} />
}

// what the item does, or what a pod or suit holds
function pills(e: Shelf): { label: string; tone: 'good' | 'bad' | 'neutral' }[] {
  if (e.kind === 'wear')
    return [
      ...(e.protection != null ? [{ label: t('Protection {n} %', { n: e.protection }), tone: 'neutral' as const }] : []),
      ...(e.tempMin != null && e.tempMax != null ? [{ label: t('{min} à {max} °C', { min: e.tempMin, max: e.tempMax }), tone: 'neutral' as const }] : []),
      ...(e.storage ? [{ label: t('Stockage {n}', { n: microScu(e.storage) }), tone: 'neutral' as const }] : []),
    ]
  if (e.kind === 'pod') {
    const vs = miningGear().vehicles
    const stock = e.it.vehicles.filter((x) => x.stock)
    const on = [...new Set(stock.map((x) => shortVehicle(vs.find((v) => v.slug === x.slug)?.name ?? x.slug)))]
    return [
      { label: t('Capacité {n}', { n: scuText(e.it.capacity) }), tone: 'neutral' },
      ...(on.length
        ? [{ label: t('D’origine : {list}', { list: on.join(', ') }), tone: 'neutral' as const }]
        : [{ label: t('Améliorée'), tone: 'good' as const }]),
    ]
  }
  const lines = statLines(e)
  const power = e.kind === 'laser' ? lines.find((l) => l.label === 'Puissance de minage' || l.label === t('Puissance de minage')) : undefined
  return [
    ...(power ? [{ label: t('Puissance {n}', { n: power.value }), tone: 'neutral' as const }] : []),
    ...lines
      .filter((l) => l.tone !== 'neutral')
      .slice(0, 3)
      .map((l) => ({ label: `${l.label} ${l.value}`, tone: l.tone })),
  ]
}

function CardPic({ e }: { e: Shelf }) {
  if (e.it.image) return <Pic src={e.it.image} alt="" icon={e.kind === 'wear' ? 'i-hex' : gearIcon(e)} width={96} />
  if (e.kind === 'pod') return <OreHold scu={e.it.capacity} pods={1} scale={podScale(e.it.capacity)} bare />
  if (e.kind === 'wear') return <MiningArt kind="tool" maker={makerOf(e)} />
  return <MiningArt kind={e.kind} size={e.kind === 'laser' ? e.it.size : null} maker={makerOf(e)} />
}

function GearCard({ e }: { e: Shelf }) {
  return (
    <CompareCard cref={e.kind === 'wear' ? null : refFor('mining', e.slug)}>
      <Link href={hrefOf(e)} className="card mg-card">
        <span className="mg-card-pic">
          <CardPic e={e} />
        </span>
        <span className="mg-card-body">
          <span className="mg-kind">{kindLabel(e)}</span>
          <b>{shortGear(e.name)}</b>
          {makerOf(e) ? <span className="muted">{makerOf(e)}</span> : null}
          <span className="mg-card-stats">
            {pills(e).map((l) => (
              <span key={l.label} className={`mg-pill${l.tone === 'neutral' ? '' : ` mg-pill--${l.tone}`}`}>
                {l.label}
              </span>
            ))}
          </span>
          <span className="mg-price">
            {e.it.price != null
              ? e.kind === 'wear' && e.set
                ? t('le set complet dès {price} aUEC', { price: num(e.it.price) })
                : t('dès {price} aUEC', { price: num(e.it.price) })
              : t('Pas en boutique')}
          </span>
        </span>
      </Link>
    </CompareCard>
  )
}

export default async function MiningGearPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string; maker?: string; effect?: string; shop?: string; vehicle?: string; view?: string }>
}) {
  await initLang()
  const sp = await searchParams
  const lines = sp.view === 'table'
  const all: Shelf[] = [...gearEntries(), ...minerWear()]
  const q = (sp.q ?? '').trim().toLowerCase()
  const makers = [...new Set(all.map(makerOf).filter((m): m is string => Boolean(m)))].sort()
  // paint and reward copies left out; an item fits them as it fits their hull
  const vs = miningGear().vehicles
  const vehicles = vs.filter((v) => !vs.some((o) => o !== v && v.slug.startsWith(`${o.slug}-`)))
  const fitsCache = new Map<string, Set<string>>()
  const fitsOf = (e: Shelf) => {
    if (e.kind === 'wear' || e.kind === 'tool') return new Set<string>()
    if (!fitsCache.has(e.slug)) fitsCache.set(e.slug, new Set(fitsOn(e).map((x) => x.v.slug)))
    return fitsCache.get(e.slug)!
  }
  const type = GROUPS.find((g) => g.id === sp.type)
  const maker = sp.maker && makers.includes(sp.maker) ? sp.maker : undefined
  const effect = sp.effect && EFFECTS[sp.effect] ? sp.effect : undefined
  const shop = sp.shop === '1' ? '1' : undefined
  const vehicle = vehicles.find((v) => v.slug === sp.vehicle)
  // each chip counts what it would show with the rest of the selection
  const f = facets(all, {
    q: q && ((e) => e.name.toLowerCase().includes(q) || (makerOf(e) ?? '').toLowerCase().includes(q)),
    type: type && type.test,
    maker: maker && ((e) => makerOf(e) === maker),
    effect: effect && EFFECTS[effect].test,
    shop: shop && ((e) => e.it.price != null),
    vehicle: vehicle && ((e) => fitsOf(e).has(vehicle.slug)),
  })
  const count = f.count
  const shown = f.list
  const params = { q: sp.q, type: type?.id, maker, effect, shop, vehicle: vehicle?.slug, view: sp.view }
  const link = pageLink('/mining/materiel', params)
  const filters = [
    ...(type ? [{ label: t(type.title), href: link({ type: undefined }) }] : []),
    ...(maker ? [{ label: maker, href: link({ maker: undefined }) }] : []),
    ...(effect ? [{ label: t(EFFECTS[effect].label), href: link({ effect: undefined }) }] : []),
    ...(shop ? [{ label: t('En boutique'), href: link({ shop: undefined }) }] : []),
    ...(vehicle ? [{ label: shortVehicle(vehicle.name), href: link({ vehicle: undefined }) }] : []),
  ]
  return (
    <>
      <Link className="back" href="/minerals">
        ← {t('Minerais')}
      </Link>
      <PageHead eyebrow={t('Données du jeu')} title={t('Matériel de minage')}>
        <div className="chips" style={{ marginTop: 14 }}>
          {GROUPS.filter((g) => shown.some(g.test)).map((g) => (
            <a key={g.id} href={`#${g.id}`} className="chip chip--link">
              {t(g.title)} <span className="muted">{shown.filter(g.test).length}</span>
            </a>
          ))}
          <Link href="/guides/mining" className="chip chip--link chip--cyan">
            {t('Guide du minage')} →
          </Link>
        </div>
      </PageHead>

      <ListSplit
        side={
          <FilterPanel
            action="/mining/gear"
            keep={params}
            q={sp.q}
            placeholder={t('Nom ou fabricant : Helix, Surge, Ore Pod, Greycat…')}
            label={t('Rechercher un équipement de minage')}
            active={filters.length}
            groups={[
              {
                title: t('Type'),
                icon: 'i-pick',
                chips: GROUPS.filter((g) => f.any(g.test)).map((g) => ({
                  id: g.id,
                  label: t(g.title),
                  href: link({ type: type?.id === g.id ? undefined : g.id }),
                  on: type?.id === g.id,
                  n: count('type', g.test),
                })),
              },
              {
                title: t('Effet'),
                icon: 'i-gem',
                chips: Object.entries(EFFECTS)
                  .filter(([, x]) => f.any(x.test))
                  .map(([id, x]) => ({
                    id,
                    label: t(x.label),
                    href: link({ effect: effect === id ? undefined : id }),
                    on: effect === id,
                    n: count('effect', x.test),
                  })),
              },
              {
                title: t('Véhicule'),
                icon: 'i-ship',
                chips: vehicles
                  .filter((v) => f.any((e) => fitsOf(e).has(v.slug)))
                  .map((v) => ({
                    id: v.slug,
                    label: shortVehicle(v.name),
                    href: link({ vehicle: vehicle?.slug === v.slug ? undefined : v.slug }),
                    on: vehicle?.slug === v.slug,
                    n: count('vehicle', (e) => fitsOf(e).has(v.slug)),
                  })),
              },
              {
                title: t('Où l’avoir'),
                icon: 'i-pin',
                chips: [
                  {
                    id: 'shop',
                    label: t('En boutique'),
                    href: link({ shop: shop ? undefined : '1' }),
                    on: Boolean(shop),
                    n: count('shop', (e) => e.it.price != null),
                    look: SOURCE_LOOK.shop,
                  },
                ],
              },
              {
                title: t('Fabricant'),
                icon: 'i-wrench',
                chips: makers.map((m) => ({
                  id: m,
                  label: m,
                  href: link({ maker: maker === m ? undefined : m }),
                  on: maker === m,
                  n: count('maker', (e) => makerOf(e) === m),
                })),
              },
            ]}
          />
        }
      >
        <ActiveFilters
          count={nb(shown.length, 'équipement')}
          active={[...(q ? [{ label: `« ${sp.q!.trim()} »`, href: link({ q: undefined }) }] : []), ...filters]}
          clear={sp.view ? `/mining/gear?view=${sp.view}` : '/mining/gear'}
        />
        {!shown.length ? <p className="muted">{t('Aucun équipement ne coche tous ces critères.')}</p> : null}

        {GROUPS.map((g) => {
          // pods smallest first so their drawings grow along the row; the rest cheapest first
          const order = (x: Shelf) => (x.kind === 'pod' ? x.it.capacity : (x.it.price ?? Infinity))
          const list = shown.filter(g.test).sort((a, b) => order(a) - order(b))
          if (!list.length) return null
          return (
            <Section
              key={g.id}
              id={g.id}
              title={t(g.title)}
              // only head groups keep their hint, naming the ships they fit
              intro={g.id.startsWith('heads-') ? t(g.hint) : undefined}
              stacked
              aside={<span className="muted">{list.length}</span>}
            >
              {lines ? (
                <GearTable list={list} />
              ) : (
                <div className="mg-grid">
                  {list.map((e) => (
                    <GearCard key={e.slug} e={e} />
                  ))}
                </div>
              )}
            </Section>
          )
        })}
      </ListSplit>
    </>
  )
}
