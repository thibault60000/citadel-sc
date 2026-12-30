import { SearchInput } from '@/components/search-input'
import { Upcoming5 } from '@/components/alpha5'
import { PAGE_IMAGES } from '@/lib/images/pages'
import Link from '@/components/link'
import { Pic } from '@/components/pic'
import { MissionCard } from '@/components/cards'
import { DataTable } from '@/components/data-table'
import { LinesMore } from '@/components/lines-more'
import { ActiveFilters, FilterLink, Pager } from '@/components/filters'
import { ListSplit } from '@/components/list-split'
import { Icon } from '@/components/icon'
import { liveEvents, missions } from '@/lib/data'
import { facets } from '@/lib/filters/facets'
import type { Mission, MissionTag } from '@/lib/missions/types'
import { pageLines } from '@/lib/table/sort'
import type { TableColumn, TableRow } from '@/lib/table/types'
import { DIFFICULTY, TAGS, difficultyLabel, minutes, missionTypeFr, num, pay, plural, pageLink } from '@/lib/ui'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { currentLang, intlLocale, t } from '@/i18n/runtime'
import { localePath } from '@/i18n/config'
import { CREW_LOOK, LEGAL_LOOK, PAY_LOOK, difficultyLook, missionTypeLook, systemLook, tagLook } from '@/lib/filter-looks'
import { PageHead } from '@/components/page-head'
import { BOARDS, BoardsPanel, SCOPES, boardOf, type BoardKey } from '@/components/contract-boards'

export const generateMetadata = staticMeta(() => ({
  title: t('Contrats Star Citizen : missions, paiements et lieux'),
  description: t('Tous les contrats de SC en français : paiement, réputation, lieux, ennemis, difficulté et durée, filtrables par type et par style de jeu.'),
  path: '/contracts',
}))

const PAGE = 30
const FILTER_TAGS: MissionTag[] = [
  'fps',
  'space',
  'bunker',
  'cave',
  'derelict',
  'asteroid',
  'bounty',
  'escort',
  'defense',
  'mining',
  'salvage',
  'hauling',
  'delivery',
  'recovery',
  'investigation',
  'rescue',
  'group',
]

// columns of the "lines" view
const columns = (): TableColumn[] => [
  { key: 'name', label: t('Contrat') },
  { key: 'type', label: t('Type') },
  { key: 'contractor', label: t('Donneur'), minor: true, wrap: true },
  { key: 'systems', label: t('Systèmes'), minor: true },
  { key: 'reward', label: t('Paie'), numeric: true, hint: t('aUEC, du plus petit au plus gros paiement') },
  { key: 'rep', label: t('Réputation'), numeric: true, hint: t('Réputation gagnée') },
  { key: 'standing', label: t('Rang requis'), minor: true, wrap: true },
  { key: 'time', label: t('Durée'), numeric: true, minor: true },
  { key: 'diff', label: t('Difficulté') },
  { key: 'legal', label: t('Légalité') },
]

function row(m: Mission): TableRow {
  const hard = m.difficulty.length ? Math.max(...m.difficulty) : null
  return {
    key: m.id,
    href: `/contracts/${m.id}`,
    cells: {
      name: { v: t(m.title) },
      type: { v: t(m.typeLabel) },
      contractor: { v: t(m.contractor) },
      systems: { v: m.systems.join(', ') || null },
      reward: { v: m.rewardMax, t: pay(m), tone: m.rewardMax ? 'amber' : undefined },
      rep: { v: m.reputation, t: m.reputation ? `+${num(m.reputation)}` : '—', tone: m.reputation ? 'cyan' : undefined },
      standing: { v: t(m.standing) },
      time: { v: m.minutes, t: minutes(m.minutes) ?? '—' },
      diff: {
        v: hard,
        t: difficultyLabel(m.difficulty) ?? '—',
        tone: hard == null ? undefined : hard >= 5 ? 'red' : hard >= 4 ? 'amber' : hard <= 2 ? 'green' : undefined,
      },
      legal: { v: m.illegal ? t('Illégal') : t('Légal'), tone: m.illegal ? 'red' : 'muted' },
    },
  }
}

const href = (params: Record<string, string | undefined>) => pageLink('/contracts', params)()

const PAY: Record<string, { label: string; test: (m: Mission) => boolean }> = {
  low: { label: 'Moins de 50 k', test: (m) => m.rewardMax != null && m.rewardMax < 50000 },
  mid: { label: '50 k à 200 k', test: (m) => m.rewardMax != null && m.rewardMax >= 50000 && m.rewardMax < 200000 },
  high: { label: '200 k et plus', test: (m) => (m.rewardMax ?? 0) >= 200000 },
}
const CREW: Record<string, { label: string; test: (m: Mission) => boolean }> = {
  solo: { label: 'Solo', test: (m) => !m.tags.includes('group') },
  group: { label: 'En groupe', test: (m) => m.tags.includes('group') },
}
const LEGAL: Record<string, string> = { legal: 'Légaux', illegal: 'Illégaux' }
const SORTS: Record<string, string> = { reward: 'Meilleure paie', rep: 'Meilleure réputation', name: 'Nom' }

export default async function ContractsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await initLang()
  const sp = await searchParams
  // contracts of an event that is not running cannot be taken, so they stay hidden unless asked for
  const live = liveEvents()
  const ev = sp.ev === 'all' ? 'all' : undefined
  const asleep = (m: Mission) => Boolean(m.event && !live.has(m.event))
  // contracts the game no longer offers stay out too
  const old = sp.old === 'all' ? 'all' : undefined
  const every = missions().missions
  const all = every.filter((m) => (ev || !asleep(m)) && (old || !m.retired))
  const q = (sp.q ?? '').trim().toLowerCase()
  const tag = FILTER_TAGS.find((x) => x === sp.tag)
  const type = sp.type
  const board = sp.board && sp.board in BOARDS ? (sp.board as BoardKey) : undefined
  const guild = sp.guild
  const scope = SCOPES.find((x) => x === sp.scope)
  const system = sp.system
  const by = sp.by
  const legal = sp.legal && LEGAL[sp.legal] ? sp.legal : undefined
  const crew = sp.crew && CREW[sp.crew] ? sp.crew : undefined
  const pay = sp.pay && PAY[sp.pay] ? sp.pay : undefined
  const diff = Number(sp.diff) || 0
  const sort = sp.sort === 'name' ? 'name' : sp.sort === 'rep' ? 'rep' : 'reward'
  const page = Math.max(1, Number(sp.page) || 1)
  const view = sp.view === 'table' || sp.view === 'cards' ? sp.view : undefined
  const lines = view === 'table'

  const values = (keys: (m: Mission) => (string | null)[]) =>
    [...new Set(all.flatMap(keys).filter((k): k is string => Boolean(k)))].sort((a, b) => a.localeCompare(b))
  // the game's code goes in the URL, its label on the chip
  const types = values((m) => [m.type]).sort((a, b) => t(missionTypeFr(a)).localeCompare(t(missionTypeFr(b)), intlLocale()))
  const systems = values((m) => m.systems)
  const contractors = values((m) => [m.contractor])
  const guilds = values((m) => [m.guild ?? null])
  const isLegal = (k: string) => (m: Mission) => (k === 'illegal' ? m.illegal : !m.illegal)

  // each chip counts what it would show with the rest of the selection
  const f = facets(every, {
    // off-season contracts stay out unless switched in
    ev: !ev && ((m) => !asleep(m)),
    old: !old && ((m) => !m.retired),
    board: board && ((m) => boardOf(m) === board),
    guild: guild && ((m) => m.guild === guild),
    scope: scope && ((m) => Boolean(m.offers?.some((o) => o.scope === scope))),
    q:
      q &&
      ((m) =>
        m.title.toLowerCase().includes(q) ||
        m.titleEn?.toLowerCase().includes(q) ||
        Boolean(m.contractor?.toLowerCase().includes(q)) ||
        m.places.some((p) => p.toLowerCase().includes(q)) ||
        m.items.some((i) => i.name.toLowerCase().includes(q)) ||
        m.blueprints.some((b) => b.toLowerCase().includes(q)) ||
        (m.enemies?.ships ?? []).some((s) => s.toLowerCase().includes(q))),
    tag: tag && ((m) => m.tags.includes(tag)),
    type: type && ((m) => m.type === type),
    system: system && ((m) => m.systems.includes(system)),
    by: by && ((m) => m.contractor === by),
    legal: legal && isLegal(legal),
    crew: crew && CREW[crew].test,
    pay: pay && PAY[pay].test,
    diff: diff && ((m) => m.difficulty.includes(diff)),
  })
  const byType = f.tally('type', (m) => m.type)
  const bySystem = f.tally('system', (m) => m.systems)
  const byContractor = f.tally('by', (m) => m.contractor)
  const byDiff = f.tally('diff', (m) => m.difficulty)
  const byTag = f.tally('tag', (m) => m.tags)
  const byGuild = f.tally('guild', (m) => m.guild ?? null)
  const byScope = f.tally('scope', (m) => [...new Set((m.offers ?? []).flatMap((o) => (o.scope ? [o.scope as string] : [])))])

  let list = f.list
  list =
    sort === 'name'
      ? list.sort((a, b) => a.title.localeCompare(b.title))
      : sort === 'rep'
        ? list.sort((a, b) => (b.reputation ?? -1) - (a.reputation ?? -1))
        : list.sort((a, b) => (b.rewardMax ?? -1) - (a.rewardMax ?? -1))
  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const shown = list.slice((page - 1) * PAGE, page * PAGE)
  const base = {
    q: sp.q,
    tag,
    type,
    system,
    by,
    legal,
    crew,
    pay,
    diff: sp.diff,
    sort: sp.sort,
    ev,
    old,
    board,
    guild,
    scope,
    view,
    order: lines ? sp.order : undefined,
  }
  const link = (p: Record<string, string | undefined>) => href({ ...base, page: undefined, ...p })
  // the lines view is sorted and paged on the server
  const table = lines ? pageLines(list.map(row), columns(), sp, { key: sort, dir: sort === 'name' ? 'asc' : 'desc' }) : null
  const chip = (key: keyof typeof base, value: string) => link({ [key]: base[key] === value ? undefined : value })

  const active: { label: string; href: string }[] = [
    ...(board ? [{ label: BOARDS[board].name, href: link({ board: undefined }) }] : []),
    ...(guild ? [{ label: guild, href: link({ guild: undefined }) }] : []),
    ...(scope ? [{ label: scope, href: link({ scope: undefined }) }] : []),
    ...(tag ? [{ label: t(TAGS[tag].label), href: link({ tag: undefined }) }] : []),
    ...(type ? [{ label: t(missionTypeFr(type)), href: link({ type: undefined }) }] : []),
    ...(system ? [{ label: system, href: link({ system: undefined }) }] : []),
    ...(by ? [{ label: t(by), href: link({ by: undefined }) }] : []),
    ...(legal ? [{ label: t(LEGAL[legal]), href: link({ legal: undefined }) }] : []),
    ...(crew ? [{ label: t(CREW[crew].label), href: link({ crew: undefined }) }] : []),
    ...(pay ? [{ label: t('Paie : {pay}', { pay: t(PAY[pay].label).toLowerCase() }), href: link({ pay: undefined }) }] : []),
    ...(diff && DIFFICULTY[diff] ? [{ label: t(DIFFICULTY[diff]), href: link({ diff: undefined }) }] : []),
    ...(sort !== 'reward' ? [{ label: t('Tri : {sort}', { sort: t(SORTS[sort]) }), href: link({ sort: undefined, order: undefined }) }] : []),
    ...(ev ? [{ label: t('Événements hors saison inclus'), href: link({ ev: undefined }) }] : []),
    ...(old ? [{ label: t('Contrats retirés inclus'), href: link({ old: undefined }) }] : []),
  ]

  return (
    <>
      <PageHead eyebrow={t('Missions')} title={t('Contrats')} />

      <BoardsPanel counts={(b) => f.count('board', (m) => boardOf(m) === b)} href={(b) => chip('board', b)} />

      <Upcoming5 spot="contracts" />

      <Link href="/contracts/scenarios" className="panel story-teaser">
        <span className="story-teaser-pic">
          <Pic src={PAGE_IMAGES.reccoPortrait} alt="" icon="i-event" width={64} />
        </span>
        <div>
          <p className="eyebrow">{t('Scénario')}</p>
          <b>{t('Recco Battaglia et les missions à suivre')}</b>
        </div>
        <span className="link-more">{t('Voir')} →</span>
      </Link>

      <Link href="/contracts/reputations" className="btn btn--ghost rep-all">
        <Icon name="i-star" size={16} /> {t('Toutes les réputations')}
      </Link>

      <ListSplit
        side={
          <div className="sf">
            <form className="sf-search" action={localePath(currentLang(), '/contracts')}>
              {Object.entries({ ...base, q: undefined }).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
              <Icon name="i-search" size={16} />
              <SearchInput
                name="q"
                defaultValue={sp.q}
                placeholder={t('Contrat, lieu, faction, vaisseau ennemi, plan…')}
                aria-label={t('Rechercher un contrat')}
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
                    <Icon name="i-bookmark" size={13} />
                    {t('Où le prendre')}
                  </p>
                  <div className="sf-chips">
                    {(Object.keys(BOARDS) as BoardKey[]).map((b) => (
                      <FilterLink key={b} href={chip('board', b)} on={board === b} n={f.count('board', (m) => boardOf(m) === b)} look={BOARDS[b]}>
                        {BOARDS[b].name}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-shield" size={13} />
                    {t('Guilde')}
                  </p>
                  <div className="sf-chips sf-chips--makers">
                    {guilds.map((g) => (
                      <FilterLink key={g} href={chip('guild', g)} on={guild === g} n={byGuild.get(g) ?? 0}>
                        {g}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-compass" size={13} />
                    {t('Portée')}
                  </p>
                  <div className="sf-chips">
                    {SCOPES.map((s) => (
                      <FilterLink key={s} href={chip('scope', s)} on={scope === s} n={byScope.get(s) ?? 0}>
                        {s}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-compass" size={13} />
                    {t('Style de jeu')}
                  </p>
                  <div className="sf-chips">
                    {FILTER_TAGS.filter((x) => x !== 'group' && (tag === x || all.some((m) => m.tags.includes(x)))).map((x) => (
                      <FilterLink key={x} href={chip('tag', x)} on={tag === x} n={byTag.get(x) ?? 0} look={tagLook(x)}>
                        {t(TAGS[x].label)}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-bookmark" size={13} />
                    {t('Type')}
                  </p>
                  <div className="sf-chips sf-chips--makers">
                    {types.map((x) => (
                      <FilterLink key={x} href={chip('type', x)} on={type === x} n={byType.get(x) ?? 0} look={missionTypeLook(missionTypeFr(x))}>
                        {t(missionTypeFr(x))}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-coins" size={13} />
                    {t('Paie')}
                  </p>
                  <div className="sf-chips">
                    {Object.entries(PAY).map(([k, v]) => (
                      <FilterLink key={k} href={chip('pay', k)} on={pay === k} n={f.count('pay', v.test)} look={PAY_LOOK[k]}>
                        {t(v.label)}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-alert" size={13} />
                    {t('Difficulté')}
                  </p>
                  <div className="sf-chips">
                    {DIFFICULTY.slice(1).map((d, i) => (
                      <FilterLink
                        key={d}
                        href={chip('diff', String(i + 1))}
                        on={diff === i + 1}
                        n={byDiff.get(String(i + 1)) ?? 0}
                        look={difficultyLook(i + 1)}
                      >
                        {t(d)}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-orbit" size={13} />
                    {t('Système')}
                  </p>
                  <div className="sf-chips">
                    {systems.map((s) => (
                      <FilterLink key={s} href={chip('system', s)} on={system === s} n={bySystem.get(s) ?? 0} look={systemLook(s)}>
                        {s}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-shield" size={13} />
                    {t('Légalité et équipe')}
                  </p>
                  <div className="sf-chips">
                    {Object.entries(LEGAL).map(([k, v]) => (
                      <FilterLink key={k} href={chip('legal', k)} on={legal === k} n={f.count('legal', isLegal(k))} look={LEGAL_LOOK[k]}>
                        {t(v)}
                      </FilterLink>
                    ))}
                    {Object.entries(CREW).map(([k, v]) => (
                      <FilterLink key={k} href={chip('crew', k)} on={crew === k} n={f.count('crew', v.test)} look={CREW_LOOK[k]}>
                        {t(v.label)}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-pin" size={13} />
                    {t('Donneur')}
                  </p>
                  <div className="sf-chips sf-chips--makers">
                    {contractors.map((c) => (
                      <FilterLink key={c} href={chip('by', c)} on={by === c} n={byContractor.get(c) ?? 0}>
                        {t(c)}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">
                    <Icon name="i-event" size={13} />
                    {t('Événements')}
                  </p>
                  <div className="sf-chips">
                    {/* counts the off-season contracts the switch adds */}
                    <FilterLink
                      href={link({ ev: ev ? undefined : 'all' })}
                      on={Boolean(ev)}
                      n={f.count('ev', asleep)}
                      look={{ icon: 'i-event', color: '#a78bfa' }}
                    >
                      {t('Inclure les événements hors saison')}
                    </FilterLink>
                    <FilterLink
                      href={link({ old: old ? undefined : 'all' })}
                      on={Boolean(old)}
                      n={f.count('old', (m) => Boolean(m.retired))}
                      look={{ icon: 'i-clock', color: '#8f9bb0' }}
                    >
                      {t('Inclure les contrats retirés')}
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
                      <Link key={k} href={link({ sort: k === 'reward' ? undefined : k, order: undefined })} className={sort === k ? 'is-on' : ''}>
                        {t(v)}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </details>
          </div>
        }
      >
        <ActiveFilters count={`${list.length} ${plural(list.length, 'contrat')}`} active={active} clear={href({ q: sp.q, view })} />
        {lines ? (
          <>
            <DataTable columns={columns()} rows={table!.rows} sort={table!.sort} paged={{ base: link({ order: undefined }), n: table!.n }} icon="i-target" />
            <LinesMore base={link({ order: undefined })} shown={table!.rows.length} total={table!.total} sort={table!.sort} />
          </>
        ) : shown.length ? (
          <div className="grid grid--wide">
            {shown.map((m) => (
              <MissionCard key={m.id} m={m} asleep={asleep(m)} />
            ))}
          </div>
        ) : (
          <p className="panel empty">{t('Aucun contrat ne correspond.')}</p>
        )}

        {pages > 1 && !lines ? <Pager page={page} pages={pages} href={(n) => href({ ...base, page: String(n) })} /> : null}
      </ListSplit>
    </>
  )
}
