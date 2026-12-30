import { DataTable } from '@/components/data-table'
import { Icon } from '@/components/icon'
import { SpotTile } from '@/components/linked'
import { ships, type Ship } from '@/lib/data'
import { placeHref } from '@/lib/links'
import type { TableColumn, TableRow } from '@/lib/table/types'
import { SIZES, career, careerStyle, compact, nb, num } from '@/lib/ui'
import { staticMeta } from '@/lib/static-meta'
import { refFor } from '@/lib/compare/build'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { shipUrlSlug } from '@/lib/ships/url'
import { WidePage } from '@/components/wide-switch'
import { PageHead } from '@/components/page-head'

export const generateMetadata = staticMeta(() => ({
  title: t('Location de vaisseaux Star Citizen : prix et comptoirs'),
  description: t(
    'Tous les vaisseaux qu’on peut louer en jeu dans Star Citizen : prix par jour, comptoirs de location par système, et combien de jours valent un achat.',
  ),
  path: '/rental',
}))

// each ship's cheapest counter is on its own page
const columns = (): TableColumn[] => [
  { key: 'name', label: t('Vaisseau') },
  { key: 'role', label: t('Rôle'), minor: true, wrap: true },
  { key: 'size', label: t('Taille'), numeric: true },
  { key: 'rent', label: t('Location'), numeric: true, hint: t('aUEC par jour, au comptoir le moins cher') },
  { key: 'counters', label: t('Comptoirs'), numeric: true, hint: t('Nombre de comptoirs qui le louent') },
  { key: 'buy', label: t('Achat'), numeric: true, minor: true, hint: t('aUEC, concession la moins chère') },
  { key: 'days', label: t('Jours = achat'), numeric: true, hint: t('Jours de location qui coûtent autant que l’achat') },
]

interface Counter {
  place: string
  system: string
  ships: Ship[]
  from: number
}

const cheapest = (s: Ship) => s.rent.reduce((a, b) => (b.price < a.price ? b : a))

function row(s: Ship): TableRow {
  const r = cheapest(s)
  const buy = s.buy[0]?.price ?? null
  const days = buy ? Math.round(buy / r.price) : null
  return {
    key: s.slug,
    compare: refFor('ship', s.slug),
    href: `/ships/${shipUrlSlug(s.slug)}`,
    image: s.images[0] ?? null,
    cells: {
      name: { v: s.name },
      role: {
        v: [career(s.career), t(s.role)].filter(Boolean).join(' · ') || null,
        t: t(s.role) ?? '',
        tag: s.career ? { label: career(s.career) ?? s.career, ...careerStyle(s.career) } : undefined,
      },
      size: { v: s.size, t: s.size ? t(SIZES[s.size]) : '—', tag: s.size ? { bars: s.size } : undefined },
      rent: { v: r.price, t: `${num(r.price)} aUEC`, tone: 'green' },
      counters: { v: s.rent.length },
      buy: { v: buy, t: buy ? `${compact(buy)} aUEC` : t('Non vendu'), tone: buy ? 'amber' : 'muted' },
      days: { v: days, t: days ? t('{n} j', { n: num(days) }) : '—' },
    },
  }
}

export default async function RentalsPage() {
  await initLang()
  const list = ships()
    .filter((s) => s.rent.length)
    .sort((a, b) => cheapest(a).price - cheapest(b).price)

  // one tile per rental counter, grouped by system, busiest first
  const counters = new Map<string, Counter>()
  for (const s of list)
    for (const r of s.rent) {
      const k = `${r.system}|${r.place}`
      const c = counters.get(k) ?? { place: r.place, system: r.system, ships: [], from: Infinity }
      c.ships.push(s)
      c.from = Math.min(c.from, r.price)
      counters.set(k, c)
    }
  const systems = Object.entries([...counters.values()].reduce<Record<string, Counter[]>>((a, c) => ((a[c.system] ??= []).push(c), a), {}))
    .map(([system, cs]) => [system, cs.sort((a, b) => b.ships.length - a.ships.length || a.place.localeCompare(b.place))] as const)
    .sort((a, b) => b[1].length - a[1].length)

  return (
    <>
      <WidePage />
      <PageHead eyebrow={t('Hangar')} title={t('Location de vaisseaux')} />

      <section className="panel block">
        <h2>
          <Icon name="i-key" size={18} /> {t('Les comptoirs')}
        </h2>
        {systems.map(([system, cs]) => (
          <div key={system}>
            <h3 className="lo-title">{system}</h3>
            <div className="spots">
              {cs.map((c) => (
                <SpotTile key={c.place} href={placeHref(c.place, c.system)}>
                  <b>{c.place}</b>
                  <span>{nb(c.ships.length, 'vaisseau', 'vaisseaux')}</span>
                  <div className="price">{t('dès {price} aUEC / jour', { price: num(c.from) })}</div>
                </SpotTile>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="block">
        <h2>
          <Icon name="i-ship" size={18} /> {t('Vaisseaux à louer')}
        </h2>
        <DataTable columns={columns()} rows={list.map(row)} sort={{ key: 'rent', dir: 'asc' }} icon="i-ship" />
      </section>
    </>
  )
}
