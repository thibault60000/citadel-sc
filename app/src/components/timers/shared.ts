import { phasesOf, useTimers } from '@/lib/timers/store'
import { useDefs } from '@/lib/timers/custom'
import type { RunningTimer, TimerDef } from '@/lib/timers/types'
import { intlLocale } from '@/i18n/runtime'

export const at = (ms: number) => new Date(ms).toLocaleTimeString(intlLocale(), { hour: '2-digit', minute: '2-digit' })
export const lengthOf = (def: TimerDef) => (def.phases ? phasesOf(def).reduce((n, p) => n + p.s, 0) : (def.s ?? 0))

export function useLive() {
  const runs = useTimers()
  const { byId } = useDefs()
  return runs.map((r) => ({ run: r, def: byId(r.def) })).filter((x): x is { run: RunningTimer; def: TimerDef } => Boolean(x.def))
}
