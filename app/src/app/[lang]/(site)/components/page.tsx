import { SearchInput } from '@/components/search-input'
import Link from '@/components/link'
import { ActiveFilters, FilterLink, Pager } from '@/components/filters'
import { ListSplit } from '@/components/list-split'
import { Icon } from '@/components/icon'
import { PartTier } from '@/components/part-tier'
import { Pic } from '@/components/pic'
import { CompareCard } from '@/components/compare-buttons'
import { partRef } from '@/lib/compare/score'
import { listedParts } from '@/lib/data'
import { facets } from '@/lib/filters/facets'
import type { PartType, ShipComponent } from '@/lib/play/types'
import { staticMeta } from '@/lib/static-meta'
import { PART_CLASS } from '@/lib/ships/part-class'
import { PART_TYPE, partTypeOf } from '@/lib/ships/part-type'
import { compact, nb, pageLink } from '@/lib/ui'
import { initLang } from '@/i18n/server'
import { currentLang, intlLocale, t } from '@/i18n/runtime'
import { localePath } from '@/i18n/config'
import { PageHead } from '@/components/page-head'
import '@/styles/cards.css'

export const generateMetadata = staticMeta(() => ({
  title: t('Composants de vaisseau Star Citizen : boucliers, générateurs, armes, prix'),
  description: t(
    'Tous les composants de vaisseau de Star Citizen : boucliers, générateurs, refroidisseurs, moteurs quantiques, radars, armes et missiles, avec classe, grade, stats et prix en boutique.',
  ),
  path: '/components',
}))

const PAGE = 48
const GRADE_RANK: Record<string, number> = { A: 4, B: 3, C: 2, D: 1 }
const SORTS: Record<string, { label: string; key: (c: ShipComponent) => number }> = {
  price: { label: 'Moins cher', key: (c) => -(c.shops[0]?.price ?? Infinity) },
  size: { label: 'Plus grand', key: (c) => c.size },
  grade: { label: 'Meilleur grade', key: (c) => GRADE_RANK[c.grade ?? ''] ?? 0 },
  shops: { label: 'Plus de boutiques', key: (c) => c.shops.length },
}
const cheapest = (c: ShipComponent) => c.shops.reduce<number | null>((m, s) => (m == null || s.price < m ? s.price : m), null)

export default async function ComponentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await initLang()
  const sp = await searchParams
  const all = listedParts()
  const q = (sp.q ?? '').trim().toLowerCase()
  const type = PART_TYPE[sp.type as PartType] ? (sp.type as PartType) : undefined
  const size = sp.size != null && sp.size !== '' && Number.isFinite(Number(sp.size)) ? Number(sp.size) : null
  const cls = sp.class && PART_CLASS[sp.class] ? sp.class : undefined
  const maker = sp.maker
  const shop = sp.shop === '1'
  const sort = SORTS[sp.sort ?? ''] ? sp.sort! : ''
  const page = Math.max(1, Number(sp.page) || 1)

  const f = facets(all, {
    q: q && ((c) => c.name.toLowerCase().includes(q) || (c.maker ?? '').toLowerCase().includes(q)),
    type: type && ((c) => c.type === type),
    size: size != null && ((c) => c.size === size),
    class: cls && ((c) => c.class === cls),
    maker: maker && ((c) => c.maker === maker),
    shop: shop && ((c) => c.shops.length > 0),
  })
  const byType = f.tally('type', (c) => c.type)
  const bySize = f.tally('size', (c) => c.size)
  const byClass = f.tally('class', (c) => c.class)
  const byMaker = f.tally('maker', (c) => c.maker)
  const sizes = [...new Set(all.map((c) => c.size))].sort((a, b) => a - b)
  const makers = [...new Set(all.map((c) => c.maker).filter((m): m is string => Boolean(m)))].sort((a, b) => a.localeCompare(b, intlLocale()))

  const list = [...f.list].sort(
    sort
      ? (a, b) => SORTS[sort].key(b) - SORTS[sort].key(a)
      : // pictures first, then by kind and size
        (a, b) =>
          Number(Boolean(b.image)) - Number(Boolean(a.image)) ||
          Object.keys(PART_TYPE).indexOf(a.type) - Object.keys(PART_TYPE).indexOf(b.type) ||
          a.size - b.size ||
          a.name.localeCompare(b.name, intlLocale()),
  )
  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const shown = list.slice((page - 1) * PAGE, page * PAGE)

  const params = { q: sp.q, type, size: size != null ? String(size) : undefined, class: cls, maker, shop: shop ? '1' : undefined, sort: sp.sort }
  const link = pageLink('/components', params)
  const active: { label: string; href: string }[] = [
    ...(type ? [{ label: t(PART_TYPE[type].label), href: link({ type: undefined, page: undefined }) }] : []),
    ...(size != null ? [{ label: t('Taille {size}', { size }), href: link({ size: undefined, page: undefined }) }] : []),
    ...(cls ? [{ label: t(PART_CLASS[cls].label), href: link({ class: undefined, page: undefined }) }] : []),
    ...(maker ? [{ label: maker, href: link({ maker: undefined, page: undefined }) }] : []),
    ...(shop ? [{ label: t('En boutique'), href: link({ shop: undefined, page: undefined }) }] : []),
    ...(sort ? [{ label: t('Tri : {sort}', { sort: t(SORTS[sort].label) }), href: link({ sort: undefined, page: undefined }) }] : []),
  ]

  return (
    <>
      <PageHead eyebrow={t('Hangar')} title={t('Composants')} />

      <ListSplit
        side={
          <div className="sf">
            <form className="sf-search" action={localePath(currentLang(), '/components')}>
              {Object.entries({ ...params, q: undefined }).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
              <Icon name="i-search" size={16} />
              <SearchInput
                name="q"
                defaultValue={sp.q}
                placeholder={t('Nom ou constructeur : Tepilo, Aegis, bouclier…')}
                aria-label={t('Rechercher un composant')}
              />
            </form>

            <details className="sf-panel" open={Boolean(type || size != null || cls || maker || shop || sort)}>
              <summary>
                <Icon name="i-filter" size={16} />
                {t('Filtres')}
                {active.length ? <span className="sf-count">{active.length}</span> : null}
              </summary>
              <div className="sf-body">
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-chip" size={13} />
                    {t('Type')}
                  </p>
                  <div className="sf-chips">
                    {(Object.keys(PART_TYPE) as PartType[]).map((p) => (
                      <FilterLink key={p} href={link({ type: type === p ? undefined : p, page: undefined })} on={type === p} n={byType.get(p) ?? 0}>
                        <Icon name={PART_TYPE[p].icon} size={13} />
                        {t(PART_TYPE[p].label)}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-grid" size={13} />
                    {t('Taille')}
                  </p>
                  <div className="sf-chips">
                    {sizes.map((s) => (
                      <FilterLink
                        key={s}
                        href={link({ size: size === s ? undefined : String(s), page: undefined })}
                        on={size === s}
                        n={bySize.get(String(s)) ?? 0}
                      >
                        S{s}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-target" size={13} />
                    {t('Classe')}
                  </p>
                  <div className="sf-chips">
                    {Object.entries(PART_CLASS).map(([k, v]) => (
                      <FilterLink
                        key={k}
                        href={link({ class: cls === k ? undefined : k, page: undefined })}
                        on={cls === k}
                        n={byClass.get(k) ?? 0}
                        className="sf-chip--tag"
                        style={{ '--tag': v.color }}
                      >
                        <Icon name={v.icon} size={13} />
                        {t(v.label)}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-coins" size={13} />
                    {t('Où l’avoir')}
                  </p>
                  <div className="sf-chips">
                    <FilterLink href={link({ shop: shop ? undefined : '1', page: undefined })} on={shop} n={f.count(null, (c) => c.shops.length > 0)}>
                      {shop ? <Icon name="i-check" size={13} /> : null}
                      {t('En boutique')}
                    </FilterLink>
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-filter" size={13} />
                    {t('Trier par')}
                  </p>
                  <div className="sf-chips">
                    {Object.entries(SORTS).map(([k, v]) => (
                      <Link key={k} href={link({ sort: sort === k ? undefined : k, page: undefined })} className={sort === k ? 'is-on' : ''}>
                        {t(v.label)}
                      </Link>
                    ))}
                  </div>
                </div>
                <details className="sf-more" open={Boolean(maker)}>
                  <summary>
                    <Icon name="i-bookmark" size={13} />
                    {t('Constructeur')}
                    <span className="sf-more-val">{maker ?? t('{n} au choix', { n: makers.length })}</span>
                    <Icon name="i-chevron" size={13} />
                  </summary>
                  <div className="sf-chips sf-chips--makers">
                    {makers.map((m) => (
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
        <ActiveFilters count={nb(list.length, 'composant')} active={active} clear="/components" noView />

        <div className="grid">
          {shown.map((c) => {
            const type = partTypeOf(c)
            const price = cheapest(c)
            return (
              <CompareCard key={c.slug} cref={partRef({ slug: c.slug, name: c.name, image: c.image ?? null }, c.type)}>
                <Link href={`/components/${c.slug}`} className="card">
                  <div className="card-media">
                    <Pic src={c.image ?? null} alt={c.name} icon={type.icon} width={320} />
                  </div>
                  <div className="card-body">
                    <div>
                      <p className="eyebrow">{c.maker ?? t(type.label)}</p>
                      <h3 className="card-title">{c.name}</h3>
                    </div>
                    <p className="card-sub card-sub--tags">
                      <span>{t(type.label)}</span>
                      <PartTier size={c.size} cls={c.class} grade={c.grade} />
                    </p>
                    <div className="card-foot">
                      <span>{price != null ? t('Dès {price} aUEC', { price: compact(price) }) : t('Pas en boutique')}</span>
                      <Icon name="i-chevron" size={14} />
                    </div>
                  </div>
                </Link>
              </CompareCard>
            )
          })}
        </div>
        {!list.length ? <p className="muted">{t('Aucun composant ne coche tous ces critères.')}</p> : null}
        {pages > 1 ? <Pager page={page} pages={pages} href={(n) => link({ page: String(n) })} /> : null}
      </ListSplit>
    </>
  )
}
