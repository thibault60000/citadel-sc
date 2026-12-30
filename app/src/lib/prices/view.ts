// price history of one commodity, terminal or item, as the chart reads it (/api/prices/[kind]/[id])
import { HISTORY_FILES, emptyHistory, parseHistory, type HistoryFile, type HistoryKind, type Series } from './history'
import { msg } from '@/i18n/runtime'
import type { PriceChartData, PriceChartKind, PriceChartSeries } from './types'
import { readDataText } from '../data-dir'

const cache = new Map<HistoryKind, HistoryFile>()
function load(kind: HistoryKind): HistoryFile {
  let f = cache.get(kind)
  if (!f) {
    try {
      f = parseHistory(readDataText(HISTORY_FILES[kind])) ?? emptyHistory()
    } catch {
      f = emptyHistory()
    }
    cache.set(kind, f)
  }
  return f
}

// one value of the stored points as a series
const pick = (s: Series, i: number, meta: Omit<PriceChartSeries, 'points' | 'last'>): PriceChartSeries => ({
  ...meta,
  points: s.p.map((x) => [x[0], x[i] ?? null]),
  last: s.l,
})

const PRICE_ID = /^[a-z0-9][a-z0-9.-]{0,200}$/

export function priceChart(kind: PriceChartKind, id: string): PriceChartData | null {
  if (!PRICE_ID.test(id)) return null
  if (kind === 'commodity') {
    const s = load('commodities').series[id]
    if (!s) return null
    return {
      unit: 'aUEC/SCU',
      series: [
        pick(s, 1, { id: 'buy', label: msg('Achat, le moins cher'), tone: 'cyan', group: 'best' }),
        pick(s, 3, { id: 'sell', label: msg('Vente, le mieux payé'), tone: 'amber', group: 'best' }),
        pick(s, 2, { id: 'buy-avg', label: msg('Achat, moyenne des terminaux'), tone: 'cyan', group: 'avg' }),
        pick(s, 4, { id: 'sell-avg', label: msg('Vente, moyenne des terminaux'), tone: 'amber', group: 'avg' }),
      ].filter((x) => x.points.some((p) => p[1] != null)),
    }
  }
  if (kind === 'terminal') {
    const s = load('terminals').series[id]
    if (!s) return null
    const sell = id.split('.')[1] === 'sell'
    return {
      unit: 'aUEC/SCU',
      series: [
        pick(s, 1, {
          id: sell ? 'sell' : 'buy',
          label: sell ? msg('Prix de vente') : msg('Prix d’achat'),
          tone: sell ? 'amber' : 'cyan',
          group: 'best',
        }),
      ],
    }
  }
  const s = load('items').series[id]
  if (!s) return null
  // the average says something only where the shops disagree
  const spread = s.p.some((x) => x[1] !== x[2])
  // a rental is priced by the day (the unit is translated where it is shown)
  const rent = id.startsWith('rent.')
  return {
    unit: rent ? msg('aUEC par jour') : 'aUEC',
    series: [
      pick(s, 1, { id: 'min', label: rent ? msg('Location, prix le plus bas') : msg('Prix le plus bas'), tone: 'amber', group: 'best' }),
      ...(spread
        ? [
            pick(s, 2, {
              id: 'avg',
              label: rent ? msg('Location, prix moyen des points de vente') : msg('Prix moyen des boutiques'),
              tone: 'amber' as const,
              group: 'avg' as const,
            }),
          ]
        : []),
    ],
  }
}
