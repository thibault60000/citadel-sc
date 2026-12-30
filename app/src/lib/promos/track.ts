import type { Promo, PromoStatus } from './types'

const DAY = 86_400_000

export const statusOf = (p: Promo): PromoStatus => (p.end ? 'ended' : 'live')

// whole days a promotion has run, a started day counts; an open one runs until `now`
export function daysOf(p: Promo, now: Date): number {
  const to = p.end ? Date.parse(p.end) : now.getTime()
  return Math.max(1, Math.ceil((to - Date.parse(p.start)) / DAY))
}
