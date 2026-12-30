// what /api/prices hands the price chart (src/components/price-chart.tsx), as ready-made series

// a commodity overall, one terminal of a commodity (buying or selling), or an item in the shops
export type PriceChartKind = 'commodity' | 'terminal' | 'item'

export interface PriceChartSeries {
  id: string
  // French, translated where shown
  label: string
  tone: 'cyan' | 'amber'
  // best is the price a player gets (cheapest or best paid), avg the mean of the terminals or shops
  group: 'best' | 'avg'
  // [day, price] where the price moved, day in whole days since 1970-01-01; null when none that day
  points: [number, number | null][]
  // the last price holds until this day
  last: number
}

export interface PriceChartData {
  unit: string
  series: PriceChartSeries[]
}
