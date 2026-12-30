import { localePath } from '@/i18n/config'
import { Upcoming5 } from '@/components/alpha5'
import { SearchInput } from '@/components/search-input'
import Link from '@/components/link'
import { WikeloCard } from '@/components/cards'
import { DataTable } from '@/components/data-table'
import { ActiveFilters, FilterLink } from '@/components/filters'
import { ListSplit } from '@/components/list-split'
import { Icon } from '@/components/icon'
import { CATEGORY_LABEL, contractImage, rewardItem, rewardShip, wikelo, wikeloFrench } from '@/lib/data'
import { facets } from '@/lib/filters/facets'
import type { TableColumn, TableRow } from '@/lib/table/types'
import { nb, num, wikeloRank, pageLink } from '@/lib/ui'
import { CATEGORY_SLUG, type Contract, type ContractCategory } from '@/lib/wikelo/types'
import { staticMeta } from '@/lib/static-meta'
import { initLang } from '@/i18n/server'
import { t, currentLang } from '@/i18n/runtime'
import { gameName } from '@/lib/game-name'
import { Chip } from '@/components/linked'
import { placeHref } from '@/lib/links'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Wikelo Emporium : tous les échanges — Star Citizen'),
  description: t(
    'Tous les échanges du Wikelo Emporium dans Star Citizen : vaisseaux spéciaux, armures et armes, avec les objets à rapporter et où les trouver.',
  ),
  path: '/wikelo',
}))

const ORDER: ContractCategory[] = ['vaisseaux', 'vehicules', 'armures', 'armes', 'monnaie', 'divers']

// columns of the "lines" view
const COLUMNS: TableColumn[] = [
  { key: 'name', label: 'Échange' },
  { key: 'cat', label: 'Catégorie' },
  { key: 'contract', label: 'Contrat', minor: true, wrap: true },
  {
    key: 'items',
    label: 'Objets',
    numeric: true,
    hint: 'Objets différents à rapporter',
  },
  {
    key: 'count',
    label: 'Quantité',
    numeric: true,
    minor: true,
    hint: 'Nombre total d’objets à rapporter, hors cargaison en SCU',
  },
  {
    key: 'scu',
    label: 'SCU',
    numeric: true,
    hint: 'Cargaison à rapporter, en SCU',
  },
  { key: 'rank', label: 'Rang requis', minor: true },
  {
    key: 'rep',
    label: 'Réputation',
    numeric: true,
    hint: 'Réputation gagnée auprès de Wikelo',
  },
]

function row(c: Contract): TableRow {
  const reward = rewardItem(c)
  const count = c.orders.reduce((a, o) => a + (o.unit === 'x' ? (o.quantity ?? 0) : 0), 0)
  const scu = c.orders.reduce((a, o) => a + (o.unit === 'SCU' ? (o.quantity ?? 0) : 0), 0)
  return {
    key: c.id,
    href: `/wikelo/${c.id}`,
    image: contractImage(c),
    cells: {
      name: {
        v: rewardShip(c)?.name ?? gameName(reward?.name ?? c.rewards[0]?.name ?? c.name, reward?.nameFr),
      },

      cat: { v: ORDER.indexOf(c.category), t: t(CATEGORY_LABEL[c.category]) },
      contract: { v: t(wikeloFrench(c)?.title ?? c.name) },
      items: { v: c.orders.length },
      count: { v: count || null, t: count ? num(count) : '—' },
      scu: { v: scu || null, t: scu ? num(scu) : '—' },
      rank: {
        v: c.reputationMin,
        t: c.reputationMin ? wikeloRank(c.reputationMin) : undefined,
        tone: c.reputationMin ? 'violet' : undefined,
      },
      rep: {
        v: c.reputationGain,
        t: c.reputationGain ? `+${num(c.reputationGain)}` : '—',
        tone: c.reputationGain ? 'cyan' : undefined,
      },
    },
  }
}

const REWARDS: Record<string, { label: string; test: (c: Contract) => boolean }> = {
  ship: { label: 'Un vaisseau', test: (c) => Boolean(rewardShip(c)) },
  blueprint: {
    label: 'Un plan de fabrication',
    test: (c) => c.rewards.some((r) => r.unit === 'blueprint'),
  },
}

export default async function WikeloPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await initLang()
  const sp = await searchParams
  const all = wikelo().contracts
  const active = ORDER.find((c) => CATEGORY_SLUG[c] === sp.cat)
  const reward = sp.reward && REWARDS[sp.reward] ? sp.reward : undefined
  const ranks = [...new Set(all.map((c) => c.reputationMin).filter((r): r is string => Boolean(r)))].sort()
  const rank = sp.rank === 'none' || ranks.includes(sp.rank ?? '') ? sp.rank : undefined
  const rep = sp.rep === '1'
  const q = (sp.q ?? '').trim().toLowerCase()
  const view = sp.view === 'table' || sp.view === 'cards' ? sp.view : undefined
  const lines = view === 'table'

  const params = {
    q: sp.q,
    cat: active && CATEGORY_SLUG[active],
    reward,
    rank,
    rep: rep ? '1' : undefined,
    view,
  }
  const link = pageLink('/wikelo', params)
  const chip = (key: keyof typeof params, value: string) => link({ [key]: params[key] === value ? undefined : value })
  const hasRank = (c: Contract, r: string) => (r === 'none' ? !c.reputationMin : c.reputationMin === r)

  // each chip counts what it would show with the rest of the selection
  const f = facets(all, {
    q:
      q &&
      ((c) =>
        [c.name, wikeloFrench(c)?.title ?? '', rewardItem(c)?.nameFr ?? '', ...c.rewards.map((r) => r.name), ...c.orders.map((o) => o.name)].some((n) =>
          n.toLowerCase().includes(q),
        )),
    cat: active && ((c) => c.category === active),
    reward: reward && REWARDS[reward].test,
    rank: rank && ((c) => hasRank(c, rank)),
    rep: rep && ((c) => Boolean(c.reputationGain)),
  })
  const list = f.list.sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category))

  const pills: { label: string; href: string }[] = [
    ...(active ? [{ label: t(CATEGORY_LABEL[active]), href: link({ cat: undefined }) }] : []),
    ...(reward ? [{ label: t(REWARDS[reward].label), href: link({ reward: undefined }) }] : []),
    ...(rank
      ? [
          {
            label: rank === 'none' ? t('Sans rang requis') : t('Rang : {rank}', { rank: wikeloRank(rank) }),
            href: link({ rank: undefined }),
          },
        ]
      : []),
    ...(rep ? [{ label: t('Donne de la réputation'), href: link({ rep: undefined }) }] : []),
  ]

  return (
    <>
      <PageHead eyebrow="Banu · Wikelo Emporium" amber title={t('Les échanges de Wikelo')}>
        <div className="chips" style={{ marginTop: 10 }}>
          {['Dasi', 'Selo', 'Kinga'].map((n) => (
            <Chip key={n} href={placeHref(`Wikelo Emporium ${n} Station`)}>
              {n} Station
            </Chip>
          ))}
        </div>
        <Link href="/wikelo/inventory" className="btn btn--ghost wk-cta">
          <Icon name="i-bookmark" size={15} /> {t('Suivre mon inventaire')}
        </Link>
      </PageHead>

      <Upcoming5 spot="wikelo" />

      <ListSplit
        side={
          <div className="sf">
            <form className="sf-search" action={localePath(currentLang(), '/wikelo')}>
              {Object.entries({ ...params, q: undefined }).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
              <Icon name="i-search" size={16} />
              <SearchInput name="q" defaultValue={sp.q} placeholder={t('Vaisseau, armure, objet demandé…')} aria-label={t('Rechercher un échange')} />
            </form>

            <details className="sf-panel">
              <summary>
                <Icon name="i-filter" size={16} />
                {t('Filtres')}
                {pills.length ? <span className="sf-count">{pills.length}</span> : null}
              </summary>
              <div className="sf-body">
                <div className="sf-group">
                  <p className="sf-title">{t('Catégorie')}</p>
                  <div className="sf-chips">
                    {ORDER.filter((c) => f.any((x) => x.category === c)).map((c) => (
                      <FilterLink key={c} href={chip('cat', CATEGORY_SLUG[c])} on={active === c} n={f.count('cat', (x) => x.category === c)}>
                        {t(CATEGORY_LABEL[c])}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">{t('Récompense')}</p>
                  <div className="sf-chips">
                    {Object.entries(REWARDS).map(([k, v]) => (
                      <FilterLink key={k} href={chip('reward', k)} on={reward === k} n={f.count('reward', v.test)}>
                        {t(v.label)}
                      </FilterLink>
                    ))}
                  </div>
                </div>
                <div className="sf-group">
                  <p className="sf-title">{t('Réputation')}</p>
                  <div className="sf-chips">
                    {['none', ...ranks].map((r) => (
                      <FilterLink key={r} href={chip('rank', r)} on={rank === r} n={f.count('rank', (c) => hasRank(c, r))}>
                        {r === 'none' ? t('Sans rang requis') : wikeloRank(r)}
                      </FilterLink>
                    ))}
                    <FilterLink href={link({ rep: rep ? undefined : '1' })} on={rep} n={f.count(null, (c) => Boolean(c.reputationGain))}>
                      {rep ? <Icon name="i-check" size={13} /> : null}
                      {t('Donne de la réputation')}
                    </FilterLink>
                  </div>
                </div>
              </div>
            </details>
          </div>
        }
      >
        <ActiveFilters count={nb(list.length, 'échange')} active={pills} clear={link({ cat: undefined, reward: undefined, rank: undefined, rep: undefined })} />
        {list.length && lines ? (
          <DataTable
            columns={COLUMNS.map((c) => ({
              ...c,
              label: t(c.label),
              hint: t(c.hint) ?? undefined,
            }))}
            rows={list.map(row)}
            icon="i-ship"
          />
        ) : list.length ? (
          <div className="grid">
            {list.map((c) => (
              <WikeloCard key={c.id} c={c} />
            ))}
          </div>
        ) : all.length ? (
          <p className="panel empty">{t('Aucun échange ne coche tous ces critères.')}</p>
        ) : (
          <p className="panel empty">{t("Le catalogue de Wikelo n'a pas encore été récupéré.")}</p>
        )}
      </ListSplit>
    </>
  )
}
