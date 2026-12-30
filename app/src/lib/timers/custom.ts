// the player's own timers, changed durations and pins, kept in this browser. `useDefs` gives the catalogue as this
// player sees it (page, floating button, dashboard blocks)
import { useMemo } from 'react'
import { track } from '../analytics/client'
import { localStore } from '../local-store'
import { TIMERS } from './catalog'
import type { TimerDef, TimerTone } from './types'
import { msg } from '@/i18n/runtime'

export interface CustomPhase {
  label: string
  s: number
}
export interface CustomTimer {
  id: string
  name: string
  where?: string
  // a countdown…
  s?: number
  // …or phases, looping when `loop`
  phases?: CustomPhase[]
  loop?: boolean
  // asks for a name at each start (one per station, per ship…)
  multi?: boolean
}
// the player's durations for a site timer, its countdown or each phase in order
interface Override {
  s?: number
  phases?: number[]
}

const ID = /^u-[a-z0-9]{4,12}$/
const secs = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.min(Math.round(n), 30 * 86400) : undefined)
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

function cleanCustom(v: unknown): CustomTimer[] {
  if (!Array.isArray(v)) return []
  const out: CustomTimer[] = []
  for (const x of v.slice(0, 40)) {
    const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>
    const id = text(o.id, 20)
    const name = text(o.name, 60)
    if (!ID.test(id) || !name) continue
    const phases = Array.isArray(o.phases)
      ? o.phases
          .slice(0, 12)
          .map((p) => ({ label: text((p as CustomPhase)?.label, 40) || msg('Phase'), s: secs((p as CustomPhase)?.s) ?? 0 }))
          .filter((p) => p.s > 0)
      : []
    const s = secs(o.s)
    if (!phases.length && !s) continue
    out.push({
      id,
      name,
      where: text(o.where, 80) || undefined,
      ...(phases.length ? { phases, loop: o.loop === true } : { s }),
      multi: o.multi === true,
    })
  }
  return out
}

function cleanOverrides(v: unknown): Record<string, Override> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  const out: Record<string, Override> = {}
  for (const [id, o] of Object.entries(v as Record<string, Override>)) {
    if (!TIMERS.some((t) => t.id === id) || !o || typeof o !== 'object') continue
    const s = secs(o.s)
    const phases = Array.isArray(o.phases) ? o.phases.map(secs) : []
    if (phases.length && phases.every((p) => p != null)) out[id] = { phases: phases as number[] }
    else if (s) out[id] = { s }
  }
  return out
}

export const customTimers = localStore<CustomTimer[]>('lc-timer-custom', [], cleanCustom)
const overrides = localStore<Record<string, Override>>('lc-timer-over', {}, cleanOverrides)
export const pins = localStore<string[]>('lc-timer-pins', [], (v) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 30) : []))

export const newCustomId = () => `u-${Math.random().toString(36).slice(2, 10)}`

export function saveCustom(t: CustomTimer) {
  const fresh = !customTimers.get().some((c) => c.id === t.id)
  customTimers.update((all) => (fresh ? [...all, t] : all.map((c) => (c.id === t.id ? t : c))))
  if (fresh) track('timer_custom_created', { kind: t.phases ? (t.loop ? 'loop' : 'phases') : 'countdown' })
}
export function deleteCustom(id: string) {
  customTimers.update((all) => all.filter((c) => c.id !== id))
  pins.update((all) => all.filter((x) => x !== id))
}
export const setOverride = (id: string, o: Override | null) =>
  overrides.update((all) => {
    const { [id]: _, ...rest } = all
    return o ? { ...rest, [id]: o } : rest
  })
export const togglePin = (id: string) => pins.update((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]))

const PHASE_TONES: TimerTone[] = ['cyan', 'amber', 'green', 'violet', 'red']

export function customDef(c: CustomTimer): TimerDef {
  return {
    id: c.id,
    name: c.name,
    group: 'mine',
    // in French like the site's timers (catalog.ts), translated where shown
    where: c.where || msg('Mon minuteur'),
    trigger: c.phases ? (c.loop ? msg('Un cycle qui recommence tout seul.') : msg('Des étapes, l’une après l’autre.')) : msg('Un compte à rebours.'),
    ...(c.phases ? { phases: c.phases.map((p, i) => ({ ...p, tone: PHASE_TONES[i % PHASE_TONES.length] })), loop: c.loop } : { s: c.s }),
    multi: c.multi ? msg('Son nom ?') : undefined,
    confidence: 'high',
    patch: '—',
    sources: [],
    own: true,
  }
}

export function withOverride(def: TimerDef, o?: Override): TimerDef {
  if (!o) return def
  if (o.phases && def.phases && o.phases.length === def.phases.length && !def.global)
    return { ...def, phases: def.phases.map((p, i) => ({ ...p, s: o.phases![i] })), edited: true }
  if (o.s && !def.phases) return { ...def, s: o.s, edited: true }
  return def
}

export function allDefs(custom: CustomTimer[], over: Record<string, Override>): TimerDef[] {
  return [...custom.map(customDef), ...TIMERS.map((t) => withOverride(t, over[t.id]))]
}

// the player's own timers first, then the site's with their durations
export function useDefs() {
  const custom = customTimers.use()
  const over = overrides.use()
  return useMemo(() => {
    const defs = allDefs(custom, over)
    const map = new Map(defs.map((d) => [d.id, d]))
    return { defs, byId: (id: string) => map.get(id) ?? null }
  }, [custom, over])
}
