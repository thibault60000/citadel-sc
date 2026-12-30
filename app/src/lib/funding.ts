// the game's crowdfunding, month by month (funding.json), and what the page works out of it

// [« 2026-11 », dollars of the month, citizens at its end (null when unknown)]
export type FundingMonth = [string, number, number | null]
export interface FundingFile {
  updatedAt: string | null
  total: number
  citizens: number
  months: FundingMonth[]
}

export type FundingMetric = 'usd' | 'citizens'

// a figure a month: the dollars, or the citizens who joined (null when either end is unknown)
export function monthly(months: FundingMonth[], metric: FundingMetric): Map<string, number | null> {
  const out = new Map<string, number | null>()
  months.forEach(([m, usd, citizens], i) => {
    if (metric === 'usd') return out.set(m, usd)
    const before = i ? months[i - 1][2] : 0
    return out.set(m, citizens == null || before == null ? null : citizens - before)
  })
  return out
}

export const yearsOf = (months: FundingMonth[]): number[] => [...new Set(months.map(([m]) => Number(m.slice(0, 4))))]

// a year's twelve months; undefined for one that is not there (before the campaign, or still to come)
export const yearMonths = (by: Map<string, number | null>, year: number): (number | null | undefined)[] =>
  Array.from({ length: 12 }, (_, i) => by.get(`${year}-${String(i + 1).padStart(2, '0')}`))

export const sum = (list: (number | null | undefined)[]): number => list.reduce<number>((n, v) => n + (v ?? 0), 0)

export const change = (now: number | null | undefined, then: number | null | undefined): number | null =>
  now == null || !then || then < 0 ? null : (now / then - 1) * 100

// both years over the months they share: the month under way counts in neither
export function sameMonths(a: (number | null | undefined)[], b: (number | null | undefined)[], running: number | null): [number, number] {
  const both = a.map((v, i) => v != null && b[i] != null && i !== running)
  return [sum(a.filter((_, i) => both[i])), sum(b.filter((_, i) => both[i]))]
}
