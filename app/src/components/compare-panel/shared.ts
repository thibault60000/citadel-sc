import { intlLocale } from '@/i18n/runtime'

// one colour per column across table, radar and verdict; theme tokens (the light theme darkens them),
// never the yellow of what is touched nor the red of danger
export const COLORS = ['var(--blue)', 'var(--violet)', 'var(--green)', 'var(--amber)', 'var(--ink-2)', 'color-mix(in srgb, var(--blue) 50%, var(--green))']

export const fmt = (v: number | null) =>
  v == null ? '—' : Math.abs(v) >= 1000 ? Math.round(v).toLocaleString(intlLocale()) : v.toLocaleString(intlLocale(), { maximumFractionDigits: 2 })
export const signed = (p: number) => `${p > 0 ? '+' : ''}${Math.abs(p) >= 10 ? Math.round(p) : p.toFixed(1)} %`

// a stat group merged across the compared items
export interface StatGroup {
  id: string
  label: string
  icon: string
  stats: { id: string; label: string; unit?: string; better?: 'high' | 'low'; glyph?: string }[]
}
