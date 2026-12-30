import type { ExpoSlot } from '@/lib/events/expo'

export const day = (s: string, end = false) => new Date(`${s}T${end ? '23:59:00' : '00:00:00'}Z`)

export function slotState(s: ExpoSlot, now: Date): 'now' | 'past' | 'next' {
  if (day(s.to, true) < now) return 'past'
  return day(s.from) <= now ? 'now' : 'next'
}
