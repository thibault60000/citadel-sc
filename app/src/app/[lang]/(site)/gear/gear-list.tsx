// shared by the armour list (/gear) and the weapon list (/weapons)
import { SearchInput } from '@/components/search-input'
import { Upcoming5 } from '@/components/alpha5'
import { localePath } from '@/i18n/config'
import Link from '@/components/link'
import { DataTable } from '@/components/data-table'
import { LinesMore } from '@/components/lines-more'
import { ActiveFilters, FilterLink, Pager } from '@/components/filters'
import { ListSplit } from '@/components/list-split'
import { GearCard, SetCard } from '@/components/gear'
import { ArmorOwnedTabs, MyArmors, type OwnedArmorItem, type OwnedArmorSet } from '@/components/armor-owned'
import { Icon } from '@/components/icon'
import { gameName } from '@/lib/game-name'
import { gear, gearSets, inWikelo } from '@/lib/data'
import { facets, type Filters } from '@/lib/filters/facets'
import type { Gear } from '@/lib/gear/types'
import { pageLines } from '@/lib/table/sort'
import type { TableColumn } from '@/lib/table/types'
import { PIECE_LABEL, RARITY_GEAR, RARITY_ORDER, WEIGHT_LABEL, nb, weaponType, pageLink } from '@/lib/ui'
import { PIECE_LOOK, SOURCE_LOOK, WEIGHT_LOOK, rarityLook, sizeLook, weaponLook } from '@/lib/filter-looks'
import { intlLocale, t, currentLang } from '@/i18n/runtime'
import { PageHead } from '@/components/page-head'
import { ARMOR_COLUMNS, ARMOR_SET_COLUMNS, WEAPON_ITEM_COLUMNS, WEAPON_SET_COLUMNS, WEAPON_SIZE, itemRow, setRow } from './gear-table'

const PAGE = 60
const SOURCES: Record<string, { label: string; test: (g: Gear) => boolean }> = {
  loot: { label: 'Loot localisé', test: (g) => Boolean(g.loot) },
  lootable: { label: 'Lootable', test: (g) => g.lootable },
  shop: { label: 'En boutique', test: (g) => g.shops.length > 0 },
  plan: { label: 'Plan (contrat)', test: (g) => g.blueprintFrom.length > 0 },
  craft: { label: 'Fabricable', test: (g) => g.craftable },
  wikelo: { label: 'Wikelo', test: (g) => inWikelo(g) },
  event: { label: 'Événement', test: (g) => g.event.length > 0 },
}
type GearKind = 'armor' | 'weapon'
const GEAR_PATH: Record<GearKind, string> = { armor: '/gear', weapon: '/weapons' }

export function GearList({ kind, sp }: { kind: GearKind; sp: Record<string, string | undefined> }) {
  const path = GEAR_PATH[kind]
  const all = gear().filter((g) => g.kind === kind)
  const rarity = RARITY_ORDER.find((r) => r === sp.rarity)
  const piece = sp.piece && PIECE_LABEL[sp.piece] ? sp.piece : undefined
  const weight = sp.weight && WEIGHT_LABEL[sp.weight] ? sp.weight : undefined
  const wtype = sp.type
  const size = kind === 'weapon' && sp.size && WEAPON_SIZE[sp.size] ? sp.size : undefined
  const maker = sp.maker
  const source = sp.source && SOURCES[sp.source] ? sp.source : undefined
  const base = sp.base === '1'
  const q = (sp.q ?? '').trim().toLowerCase()
  const page = Math.max(1, Number(sp.page) || 1)
  const mine = kind === 'armor' && sp.owned === 'mine'
  // sets by default; a piece filter only makes sense on single pieces
  const show = sp.show === 'pieces' || piece ? 'pieces' : 'sets'
  const layout = sp.view === 'table' || sp.view === 'cards' ? sp.view : undefined
  const lines = layout === 'table'
  const cols = (c: TableColumn[]) => c.map((x) => ({ ...x, label: t(x.label), hint: x.hint && t(x.hint) }))

  const values = (key: (g: Gear) => string | null | undefined) => [...new Set(all.map(key).filter((k): k is string => Boolean(k)))]
  const types = values((g) => g.weapon?.type).sort((a, b) => (weaponType(a) ?? '').localeCompare(weaponType(b) ?? '', intlLocale()))
  const sizes = values((g) => (WEAPON_SIZE[g.weight ?? ''] ? g.weight : null)).sort((a, b) => WEAPON_SIZE[a][0] - WEAPON_SIZE[b][0])
  // placeholder names in the game files are no maker
  const makers = values((g) => (/placeholder/i.test(g.manufacturer ?? '') ? null : g.manufacturer)).sort((a, b) => a.localeCompare(b))
  const setSlugs = new Map(gearSets(kind).map((st) => [st.family, st.slug]))

  // each chip counts what it would show with the rest of the selection (sets in the sets view, pieces otherwise)
  const filters: Filters<Gear> = {
    q: q && ((g) => g.name.toLowerCase().includes(q) || (g.nameFr ?? '').toLowerCase().includes(q) || (g.manufacturer ?? '').toLowerCase().includes(q)),
    rarity: rarity && ((g) => g.rarity === rarity),
    piece: piece && ((g) => g.piece === piece),
    weight: weight && ((g) => g.weight === weight),
    type: wtype && ((g) => g.weapon?.type === wtype),
    size: size && ((g) => g.weight === size),
    maker: maker && ((g) => g.manufacturer === maker),
    source: source && SOURCES[source].test,
    base: base && ((g) => !g.variant),
  }
  const f = facets(all, filters, show === 'sets' ? (g) => (setSlugs.has(g.family) ? g.family : null) : undefined)
  const byType = f.tally('type', (g) => g.weapon?.type)
  const bySize = f.tally('size', (g) => g.weight)
  const byMaker = f.tally('maker', (g) => g.manufacturer)
  const byRarity = f.tally('rarity', (g) => g.rarity)
  // a piece always opens the pieces view, so those chips count pieces
  const byPiece = (show === 'sets' ? facets(all, filters) : f).tally('piece', (g) => g.piece)
  const byWeight = f.tally('weight', (g) => g.weight)

  const list = f.list.sort(
    (a, b) =>
      RARITY_ORDER.indexOf(a.rarity ?? 'Common') - RARITY_ORDER.indexOf(b.rarity ?? 'Common') ||
      Number(Boolean(b.loot)) - Number(Boolean(a.loot)) ||
      a.family.localeCompare(b.family) ||
      (a.piece ?? '').localeCompare(b.piece ?? ''),
  )
  const families = new Set(list.map((g) => g.family))
  const sets = gearSets(kind)
    .filter((st) => families.has(st.family))
    .sort(
      (a, b) =>
        RARITY_ORDER.indexOf(a.rarity ?? 'Common') - RARITY_ORDER.indexOf(b.rarity ?? 'Common') ||
        Number(Boolean(b.loot)) - Number(Boolean(a.loot)) ||
        b.items.length - a.items.length,
    )
  const total = show === 'sets' ? sets.length : list.length
  const pages = Math.max(1, Math.ceil(total / PAGE))
  const shown = list.slice((page - 1) * PAGE, page * PAGE)
  const shownSets = sets.slice((page - 1) * PAGE, page * PAGE)
  const params = {
    rarity,
    piece,
    weight,
    type: wtype,
    size,
    maker,
    source,
    base: base ? '1' : undefined,
    q: sp.q,
    owned: mine ? 'mine' : undefined,
    show: show === 'pieces' && !piece ? 'pieces' : undefined,
    view: layout,
    order: lines ? sp.order : undefined,
  }
  const link = pageLink(path, { ...params, page: undefined })
  // the lines view is sorted and paged on the server
  const table = !lines
    ? null
    : show === 'sets'
      ? pageLines(sets.map(setRow), cols(kind === 'weapon' ? WEAPON_SET_COLUMNS : ARMOR_SET_COLUMNS), sp)
      : pageLines(
          list.map((g) => itemRow(g, setSlugs)),
          cols(kind === 'weapon' ? WEAPON_ITEM_COLUMNS : ARMOR_COLUMNS),
          sp,
        )
  const chip = (key: keyof typeof params, value: string, current: string | undefined) => link({ [key]: current === value ? undefined : value })

  const active: { label: string; href: string }[] = [
    ...(rarity ? [{ label: t(RARITY_GEAR[rarity].label), href: link({ rarity: undefined }) }] : []),
    ...(piece ? [{ label: t(PIECE_LABEL[piece]), href: link({ piece: undefined }) }] : []),
    ...(weight ? [{ label: t('Armure {weight}', { weight: t(WEIGHT_LABEL[weight]).toLowerCase() }), href: link({ weight: undefined }) }] : []),
    ...(wtype ? [{ label: weaponType(wtype) ?? wtype, href: link({ type: undefined }) }] : []),
    ...(size ? [{ label: t('Taille {size}', { size: t(WEAPON_SIZE[size][1]).toLowerCase() }), href: link({ size: undefined }) }] : []),
    ...(source ? [{ label: t(SOURCES[source].label), href: link({ source: undefined }) }] : []),
    ...(maker ? [{ label: maker, href: link({ maker: undefined }) }] : []),
    ...(base ? [{ label: t('Modèles de base'), href: link({ base: undefined }) }] : []),
  ]
  const noun =
    show === 'sets' ? (kind === 'weapon' ? ['modèle', 'modèles'] : ['set', 'sets']) : kind === 'weapon' ? ['version', 'versions'] : ['pièce', 'pièces']

  const ownedItems: OwnedArmorItem[] = mine
    ? list.map((g) => ({
        slug: g.slug,
        name: gameName(g.name, g.nameFr),
        family: g.family,
        setSlug: setSlugs.get(g.family) ?? null,
        pieceLabel: t(PIECE_LABEL[g.piece ?? ''] ?? 'Pièce'),
        variant: g.variant,
        weightLabel: g.weight && WEIGHT_LABEL[g.weight] ? t(WEIGHT_LABEL[g.weight]) : null,
      }))
    : []
  const ownedSets: OwnedArmorSet[] = mine
    ? sets.map((st) => ({
        slug: st.slug,
        family: st.family,
        totalPieces: st.pieces.length,
        baseSlugs: st.items.filter((i) => !i.variant).map((i) => i.slug),
        allSlugs: st.items.map((i) => i.slug),
      }))
    : []

  return (
    <>
      <PageHead eyebrow={t('Équipement')} title={kind === 'weapon' ? t('Armes') : t('Armures')} />
      {kind === 'weapon' ? <Upcoming5 spot="weapons" /> : null}
      {kind === 'armor' ? (
        <ArmorOwnedTabs
          mine={mine}
          all={all.length}
          mineHref={link({ owned: 'mine', page: undefined })}
          allHref={link({ owned: undefined, page: undefined })}
        />
      ) : null}

      <ListSplit
        side={
          <div className="sf">
            <form className="sf-search" action={localePath(currentLang(), path)}>
              {Object.entries({ ...params, q: undefined }).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
              <Icon name="i-search" size={16} />
              <SearchInput
                name="q"
                defaultValue={sp.q}
                placeholder={kind === 'weapon' ? 'P8-AR, Arrowhead, Killshot…' : 'Palatino, Antium, Overlord…'}
                aria-label={kind === 'weapon' ? t('Rechercher une arme') : t('Rechercher une armure')}
              />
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
                    <Icon name="i-gem" size={13} />
                    {t('Rareté')}
                  </p>
                  <div className="sf-chips">
                    {RARITY_ORDER.filter((r) => f.any((g) => g.rarity === r)).map((r) => (
                      <FilterLink key={r} href={chip('rarity', r, rarity)} on={rarity === r} n={byRarity.get(r) ?? 0} look={rarityLook(r)}>
                        {t(RARITY_GEAR[r].label)}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                {kind === 'armor' ? (
                  <>
                    <div className="sf-group">
                      <p className="sf-title">
                        <Icon name="i-helmet" size={13} />
                        {t('Pièce')}
                      </p>
                      <div className="sf-chips">
                        {Object.entries(PIECE_LABEL).map(([k, v]) => (
                          <FilterLink key={k} href={chip('piece', k, piece)} on={piece === k} n={byPiece.get(k) ?? 0} look={PIECE_LOOK[k]}>
                            {t(v)}
                          </FilterLink>
                        ))}
                      </div>
                    </div>
                    <div className="sf-group">
                      <p className="sf-title">
                        <Icon name="i-shield" size={13} />
                        {t('Classe')}
                      </p>
                      <div className="sf-chips">
                        {Object.entries(WEIGHT_LABEL).map(([k, v]) => (
                          <FilterLink key={k} href={chip('weight', k, weight)} on={weight === k} n={byWeight.get(k) ?? 0} look={WEIGHT_LOOK[k]}>
                            {t(v)}
                          </FilterLink>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="sf-group">
                      <p className="sf-title">
                        <Icon name="i-target" size={13} />
                        {t('Type')}
                      </p>
                      <div className="sf-chips">
                        {types.map((ty) => (
                          <FilterLink
                            key={ty}
                            href={chip('type', ty, wtype)}
                            on={wtype === ty}
                            n={byType.get(ty) ?? 0}
                            look={weaponLook(`${ty} ${weaponType(ty)}`)}
                          >
                            {weaponType(ty)}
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
                            href={chip('size', s, size)}
                            on={size === s}
                            n={bySize.get(s) ?? 0}
                            look={WEAPON_SIZE[s][0] ? sizeLook(WEAPON_SIZE[s][0] * 2) : weaponLook(s)}
                          >
                            {t(WEAPON_SIZE[s][1])}
                          </FilterLink>
                        ))}
                      </div>
                    </div>
                  </>
                )}
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-pin" size={13} />
                    {t('Où l’avoir')}
                  </p>
                  <div className="sf-chips">
                    {Object.entries(SOURCES)
                      .filter(([k, v]) => source === k || f.any(v.test))
                      .map(([k, v]) => (
                        <FilterLink key={k} href={chip('source', k, source)} on={source === k} n={f.count('source', v.test)} look={SOURCE_LOOK[k]}>
                          {t(v.label)}
                        </FilterLink>
                      ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-eye-off" size={13} />
                    {t('Coloris')}
                  </p>
                  <div className="sf-chips">
                    <FilterLink href={link({ base: base ? undefined : '1' })} on={base} n={f.count(null, (g) => !g.variant)}>
                      {base ? <Icon name="i-check" size={13} /> : null}
                      {t('Modèles de base seulement')}
                    </FilterLink>
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-wrench" size={13} />
                    {t('Fabricant')}
                  </p>
                  <div className="sf-chips sf-chips--makers">
                    {makers.map((m) => (
                      <FilterLink key={m} href={chip('maker', m, maker)} on={maker === m} n={byMaker.get(m) ?? 0}>
                        {m}
                      </FilterLink>
                    ))}
                  </div>
                </div>
              </div>
            </details>
          </div>
        }
      >
        {!mine ? (
          <div className="view-switch">
            <Link href={link({ show: undefined, piece: undefined, order: undefined })} aria-current={show === 'sets' ? 'true' : undefined}>
              {kind === 'weapon' ? t('Par modèle') : t('Par set')} <span className="count">{sets.length}</span>
            </Link>
            <Link href={link({ show: 'pieces', order: undefined })} aria-current={show === 'pieces' ? 'true' : undefined}>
              {kind === 'weapon' ? t('Toutes les versions') : t('Toutes les pièces')} <span className="count">{list.length}</span>
            </Link>
          </div>
        ) : null}

        {!mine ? (
          <ActiveFilters
            count={nb(total, noun[0], noun[1])}
            active={active}
            clear={link({
              rarity: undefined,
              piece: undefined,
              weight: undefined,
              type: undefined,
              size: undefined,
              maker: undefined,
              source: undefined,
              base: undefined,
            })}
          />
        ) : active.length ? (
          <ActiveFilters
            count={nb(list.length, 'pièce filtrée', 'pièces filtrées')}
            active={active}
            clear={link({
              rarity: undefined,
              piece: undefined,
              weight: undefined,
              type: undefined,
              size: undefined,
              maker: undefined,
              source: undefined,
              base: undefined,
            })}
          />
        ) : null}

        {mine ? (
          <MyArmors items={ownedItems} sets={ownedSets} total={all.length} filtered={active.length > 0 || Boolean(q)} />
        ) : table ? (
          <>
            <DataTable
              key={show}
              columns={cols(
                show === 'sets' ? (kind === 'weapon' ? WEAPON_SET_COLUMNS : ARMOR_SET_COLUMNS) : kind === 'weapon' ? WEAPON_ITEM_COLUMNS : ARMOR_COLUMNS,
              )}
              rows={table.rows}
              sort={table.sort}
              paged={{ base: link({ order: undefined }), n: table.n }}
              icon={kind === 'weapon' ? 'i-target' : 'i-hex'}
            />
            <LinesMore base={link({ order: undefined })} shown={table.rows.length} total={table.total} sort={table.sort} />
          </>
        ) : show === 'sets' ? (
          <div className="grid set-grid">
            {shownSets.map((st) => (
              <SetCard key={st.slug} s={st} />
            ))}
          </div>
        ) : (
          <div className="grid gear-grid">
            {shown.map((g) => (
              <GearCard key={g.slug} g={g} />
            ))}
          </div>
        )}
        {!mine && !total ? <p className="muted">{t('Aucun équipement ne coche tous ces critères.')}</p> : null}
        {!mine && pages > 1 && !lines ? <Pager page={page} pages={pages} href={(n) => link({ page: String(n) })} /> : null}
      </ListSplit>
    </>
  )
}
