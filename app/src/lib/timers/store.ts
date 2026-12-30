// started timers, kept in this browser with their start time (every tab shares them), so a countdown survives a
// reload, a closed tab or a night
import { useEffect, useState } from 'react'
import { track } from '../analytics/client'
import { localStore } from '../local-store'
import type { RunningTimer, TimerDef, TimerPhase } from './types'
import { t } from '@/i18n/runtime'

const valid = (t: unknown): t is RunningTimer =>
  Boolean(
    t &&
    typeof t === 'object' &&
    typeof (t as RunningTimer).key === 'string' &&
    typeof (t as RunningTimer).def === 'string' &&
    Number.isFinite((t as RunningTimer).at),
  )

export const timers = localStore<RunningTimer[]>('lc-timers', [], (v) => (Array.isArray(v) ? v.filter(valid).slice(0, 60) : []))
export const useTimers = timers.use

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export function startTimer(def: TimerDef, opts: { s?: number; label?: string; at?: number } = {}) {
  // a countdown keeps its length: changing the timer's duration later does not move the ones already running
  const run: RunningTimer = {
    key: uid(),
    def: def.id,
    at: opts.at ?? Date.now(),
    s: def.phases ? undefined : (opts.s ?? def.s),
    label: opts.label?.trim() || undefined,
  }
  timers.update((all) => [run, ...all])
  track('timer_started', {
    timer: def.own ? 'perso' : def.id,
    group: def.group,
    custom: Boolean(def.custom),
    synced: opts.at != null,
    edited: Boolean(def.edited),
  })
  return run.key
}

export const stopTimer = (key: string) => timers.update((all) => all.filter((t) => t.key !== key))
export const restartTimer = (key: string) =>
  timers.update((all) => all.map((t) => (t.key === key ? { ...t, at: Date.now(), told: undefined, warned: undefined } : t)))
export const markTold = (key: string, at: number) => timers.update((all) => all.map((t) => (t.key === key ? { ...t, told: at } : t)))
export const markWarned = (key: string, at: number) => timers.update((all) => all.map((t) => (t.key === key ? { ...t, warned: at } : t)))

// « phase n, m seconds left », as the player sees it in game -> the moment the first phase began
function syncedStart(def: TimerDef, index: number, left: number) {
  const phases = phasesOf(def)
  const before = phases.slice(0, index).reduce((n, p) => n + p.s, 0)
  return Date.now() - (before + phases[index].s - left) * 1000
}
export function syncTimer(key: string, def: TimerDef, index: number, left: number) {
  const at = syncedStart(def, index, left)
  timers.update((all) => all.map((t) => (t.key === key ? { ...t, at, told: undefined } : t)))
}

// loops every server shares (the executive hangar) always run, from the known reference or one the player set from
// the game
const shifts = localStore<Record<string, number>>('lc-timer-sync', {}, (v) =>
  v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, n]) => Number.isFinite(n))) : {},
)
export const useShifts = shifts.use
export const resyncGlobal = (def: TimerDef, index: number, left: number) => {
  shifts.update((all) => ({ ...all, [def.id]: syncedStart(def, index, left) }))
  track('timer_synced', { timer: def.id })
}
export const resetGlobal = (id: string) =>
  shifts.update((all) => {
    const { [id]: _, ...rest } = all
    return rest
  })
export const globalRun = (def: TimerDef, set: Record<string, number>): RunningTimer => ({
  key: `g:${def.id}`,
  def: def.id,
  at: set[def.id] ?? def.global?.epoch ?? 0,
})

// a shared loop's phases are stretched to its measured length (185 min and a few hundred ms)
export function phasesOf(def: TimerDef): TimerPhase[] {
  const phases = def.phases ?? []
  if (!def.global) return phases
  const sum = phases.reduce((n, p) => n + p.s, 0)
  const k = def.global.cycle / 1000 / sum
  return phases.map((p) => ({ ...p, s: p.s * k }))
}

interface TimerState {
  // seconds left in the whole timer (a loop: in its current turn)
  left: number
  // 0 to 1, of the current phase (or the single countdown)
  progress: number
  done: boolean
  phase: TimerPhase | null
  index: number
  // seconds left in the phase, and the one after
  phaseLeft: number
  next: TimerPhase | null
  // ms: the last phase change or the end, for the announcements
  edge: number
}

const durationOf = (def: TimerDef, run?: RunningTimer) => (def.phases ? phasesOf(def).reduce((n, p) => n + p.s, 0) : (run?.s ?? def.s ?? 0))

export function timerState(def: TimerDef, run: RunningTimer, now: number): TimerState {
  const total = durationOf(def, run)
  let t = (now - run.at) / 1000
  if (!def.phases) {
    const left = Math.max(0, total - t)
    return {
      left,
      progress: total ? Math.min(1, t / total) : 1,
      done: left <= 0,
      phase: null,
      index: 0,
      phaseLeft: left,
      next: null,
      edge: run.at + total * 1000,
    }
  }
  const phases = phasesOf(def)
  const turn = def.loop && total ? Math.floor(Math.max(0, t) / total) : 0
  if (def.loop && total) t = ((t % total) + total) % total
  if (t >= total) {
    const last = phases[phases.length - 1]
    return { left: 0, progress: 1, done: true, phase: last, index: phases.length - 1, phaseLeft: 0, next: null, edge: run.at + total * 1000 }
  }
  let from = 0
  for (let i = 0; i < phases.length; i++) {
    const p = phases[i]
    if (t < from + p.s) {
      const next = phases[i + 1] ?? (def.loop ? phases[0] : null)
      return {
        left: total - t,
        progress: (t - from) / p.s,
        done: false,
        phase: p,
        index: i,
        phaseLeft: from + p.s - t,
        next,
        edge: run.at + (turn * total + from) * 1000,
      }
    }
    from += p.s
  }
  return { left: 0, progress: 1, done: true, phase: null, index: 0, phaseLeft: 0, next: null, edge: run.at }
}

// one tick a second while something runs, none otherwise
export function useNow(active = true) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [active])
  return now
}

// 3725 -> « 1 h 02 min », 95 -> « 1:35 »
export function clock(s: number) {
  const v = Math.max(0, Math.ceil(s))
  const h = Math.floor(v / 3600)
  const m = Math.floor((v % 3600) / 60)
  const sec = v % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`
}
export function span(s: number) {
  const v = Math.round(s)
  if (v < 60) return `${v} s`
  const d = Math.floor(v / 86400)
  const h = Math.floor((v % 86400) / 3600)
  const m = Math.round((v % 3600) / 60)
  if (d) return h ? t('{d} j {h} h', { d, h }) : t('{d} j', { d })
  if (h) return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
  return `${m} min`
}

// shared loops whose changes the player wants told (the hangar opening)
export const watched = localStore<string[]>('lc-timer-watch', [], (v) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []))
export const toggleWatch = (id: string) => watched.update((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]))
