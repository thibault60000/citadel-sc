import { commodityPic } from '@/components/commodity'
import { placeHref } from '@/lib/links'
import type { TableColumn, TableRow } from '@/lib/table/types'
import { priceLevel, priceLevelLabel, worstPriceLevel, type PlannedRoute } from '@/lib/trade/plan'
import { num } from '@/lib/ui'
import { t } from '@/i18n/runtime'

// columns of the "lines" view
export const COLUMNS: TableColumn[] = [
  { key: 'name', label: 'Marchandise' },
  { key: 'perMinute', label: 'aUEC / min', numeric: true, hint: 'Bénéfice divisé par le temps estimé, trajet d’approche compris' },
  { key: 'profit', label: 'Bénéfice', numeric: true, hint: 'aUEC gagnés sur le trajet, soute remplie' },
  { key: 'from', label: 'Acheter à', wrap: true, hint: 'Terminal et prix d’achat par SCU' },
  { key: 'to', label: 'Revendre à', wrap: true, hint: 'Terminal et prix de revente par SCU' },
  { key: 'minutes', label: 'Durée', numeric: true, hint: 'Minutes estimées : approche, chargement, vol, déchargement' },
  { key: 'pct', label: 'Marge', numeric: true, minor: true, hint: 'Gain en pourcentage du prix d’achat' },
  {
    key: 'load',
    label: 'Charge',
    numeric: true,
    minor: true,
    hint: 'SCU achetés : soute, stock au départ, demande à l’arrivée (estimée prudemment quand elle est inconnue) et mise',
  },
  { key: 'cost', label: 'Mise', numeric: true, minor: true, hint: 'aUEC à avancer pour la cargaison' },
  { key: 'notes', label: 'À savoir', minor: true, wrap: true },
]

// moon or planet, then system ("Ignis · Pyro V · Pyro")
export const whereOf = (x: { planet?: string | null; moon?: string | null; system: string }) => [x.moon, x.planet, x.system].filter(Boolean).join(' · ')

// the spot (buy or sell) responsible for the route's worst price level, to quote its average next to the badge
export function worstSpot(r: PlannedRoute, fetched: number | undefined) {
  const level = worstPriceLevel(priceLevel(r.from, fetched), priceLevel(r.to, fetched))
  const spot = priceLevel(r.to, fetched) === level ? r.to : r.from
  return { level, spot }
}

export function row(r: PlannedRoute, hold: number, fetched?: number): TableRow {
  const { level, spot } = worstSpot(r, fetched)
  const levelLabel = priceLevelLabel(level)
  const notes = [
    r.illegal ? t('Illégal') : null,
    r.auto ? t('Chargement auto') : null,
    r.from.kind === 'outpost' || r.to.kind === 'outpost' ? t('Avant-poste') : null,
    r.guess ? t('Demande estimée') : null,
    levelLabel && spot.avg ? t('{label} (moyenne {avg})', { label: levelLabel, avg: num(spot.avg) }) : levelLabel,
  ]
  return {
    key: `${r.slug}-${r.from.place}-${r.to.place}`,
    href: `/trade/${r.slug}`,
    image: commodityPic(r.slug),
    cells: {
      name: { v: t(r.commodity) },
      from: {
        v: r.from.place,
        t: `${r.from.place} (${whereOf(r.from)}) · ${num(r.from.price)}/SCU`,
        href: placeHref(r.from.place, r.from.system) ?? undefined,
      },
      to: { v: r.to.place, t: `${r.to.place} (${whereOf(r.to)}) · ${num(r.to.price)}/SCU`, href: placeHref(r.to.place, r.to.system) ?? undefined },
      profit: { v: r.profit, t: `+${num(r.profit)}`, tone: 'green' },
      perMinute: { v: r.perMinute, t: num(r.perMinute) },
      minutes: { v: r.minutes, t: `${r.minutes} min` },
      pct: { v: r.marginPct, t: `+${Math.round(r.marginPct * 100)} %` },
      load: { v: r.load, t: `${num(r.load)} SCU`, tone: r.load < hold ? 'amber' : undefined },
      cost: { v: r.cost, t: num(r.cost) },
      notes: { v: notes.filter(Boolean).join(', ') || null, tone: r.illegal ? 'red' : r.auto ? 'green' : undefined },
    },
  }
}
