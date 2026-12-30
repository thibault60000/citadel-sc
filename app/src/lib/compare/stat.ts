import type { CompareGroup, CompareItem, CompareStat } from './types'
import { t } from '@/i18n/runtime'

export type Built = Omit<CompareItem, 'groups'> & { groups: CompareGroup[] }

export const n = (v: number | null | undefined) => (v != null && Number.isFinite(v) ? v : null)
// zero usually means "not known" for these stats
export const pos = (v: number | null | undefined) => (v != null && Number.isFinite(v) && v > 0 ? v : null)

// picker filters, unknown ones left out
export const facets = (...list: [string, string | null | undefined][]): [string, string][] =>
  list.filter((f): f is [string, string] => Boolean(f[1])).map(([k, v]) => [t(k), t(v)])

export function stat(id: string, label: string, v: number | null, unit?: string, better?: 'high' | 'low', text?: string): CompareStat {
  return { id, label: t(label), v, ...(unit ? { unit } : {}), ...(better ? { better } : {}), ...(text ? { text } : {}) }
}
export const group = (id: string, label: string, icon: string, stats: CompareStat[]): CompareGroup => ({
  id,
  label: t(label),
  icon,
  stats: stats.filter((s) => s.v != null || s.text),
})
export const cheapest = (prices: number[]) => (prices.length ? Math.min(...prices) : null)
