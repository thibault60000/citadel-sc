// what the /tracker page reads out of updates.json: health, schedule, per source trends
import type { RunLog, SourceState, StepLog, StepStatus, Tier, UpdatesFile } from './types'

export const TIERS: Tier[] = ['live', 'daily', 'weekly']
const RANK: Record<Tier, number> = { live: 0, daily: 1, weekly: 2 }

// schedule of the refresh's scheduled tasks (UTC), keep both in step
const CRON: Record<Tier, string> = { live: '23 */3 * * *', daily: '47 4 * * *', weekly: '11 4 * * 1' }
// a source counts as late once its last success is older than this (its rhythm, plus the scheduler's delays)
const LATE_H: Record<Tier, number> = { live: 9, daily: 36, weekly: 24 * 9 }
// no run at all for this long means the schedule itself is stuck
const STUCK_H = 7

const H = 3_600_000

// ------------------------------------------------------------------ time --

const paris = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString('fr-FR', { timeZone: 'Europe/Paris', ...o })
export const clock = (iso: string | Date) => paris(new Date(iso), { hour: '2-digit', minute: '2-digit' })
export const dayLabel = (iso: string | Date) => paris(new Date(iso), { weekday: 'short', day: 'numeric', month: 'short' })
export const shortDate = (iso: string | Date) => paris(new Date(iso), { day: 'numeric', month: 'short' })
export const stamp = (iso: string | Date) => paris(new Date(iso), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const dayKey = (d: Date) => paris(d, { year: 'numeric', month: '2-digit', day: '2-digit' })

// "aujourd’hui", "hier", "demain" or the date, in Paris time
export function relDay(iso: string | Date, now: Date): string {
  const d = new Date(iso)
  const k = dayKey(d)
  if (k === dayKey(now)) return 'aujourd’hui'
  if (k === dayKey(new Date(now.getTime() - 24 * H))) return 'hier'
  if (k === dayKey(new Date(now.getTime() + 24 * H))) return 'demain'
  return dayLabel(d)
}

const span = (ms: number) => {
  const m = Math.round(ms / 60_000)
  if (m < 60) return `${Math.max(1, m)} min`
  const h = Math.round(m / 60)
  if (h < 48) return `${h} h`
  return `${Math.round(h / 24)} j`
}
// "il y a 2 h", "dans 47 min"
export function ago(iso: string | null | undefined, now: Date): string {
  if (!iso) return 'jamais'
  const ms = now.getTime() - new Date(iso).getTime()
  if (Math.abs(ms) < 60_000) return 'à l’instant'
  return ms > 0 ? `il y a ${span(ms)}` : `dans ${span(-ms)}`
}
export const duration = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`)

// ------------------------------------------------------------------ cron --

const fits = (spec: string, v: number) => spec.split(',').some((p) => p === '*' || (p.startsWith('*/') ? v % Number(p.slice(2)) === 0 : Number(p) === v))
const matches = (cron: string, t: Date) => {
  const [m, h, dom, mon, dow] = cron.split(' ')
  return fits(m, t.getUTCMinutes()) && fits(h, t.getUTCHours()) && fits(dom, t.getUTCDate()) && fits(mon, t.getUTCMonth() + 1) && fits(dow, t.getUTCDay())
}
// the next (or previous) minute the cron line fires, within 8 days
function slot(cron: string, from: Date, step: 1 | -1): Date | null {
  const t = new Date(from)
  t.setUTCSeconds(0, 0)
  if (step === 1) t.setUTCMinutes(t.getUTCMinutes() + 1)
  for (let i = 0; i < 60 * 24 * 8; i++, t.setUTCMinutes(t.getUTCMinutes() + step)) if (matches(cron, t)) return new Date(t)
  return null
}
export const nextRun = (tier: Tier, now: Date) => slot(CRON[tier], now, 1)

// a source is refreshed by its own tier and by every heavier one (a daily run also does the live sources)
export function nextRefresh(tier: Tier, now: Date): { at: Date; tier: Tier } | null {
  const next = TIERS.filter((t) => RANK[t] >= RANK[tier])
    .map((t) => ({ at: nextRun(t, now), tier: t }))
    .filter((x): x is { at: Date; tier: Tier } => !!x.at)
  return next.sort((a, b) => a.at.getTime() - b.at.getTime())[0] ?? null
}

// how late GitHub starts scheduled runs, as the median gap past their slot
export function scheduleDelay(history: RunLog[]): number | null {
  const gaps = history
    .filter((r) => r.trigger === 'schedule')
    .map((r) => {
      // the run itself starts a bit before it writes its log
      const at = new Date(new Date(r.at).getTime() - r.seconds * 1000)
      const s = slot(CRON[r.tier], new Date(at.getTime() + 60_000), -1)
      return s ? at.getTime() - s.getTime() : null
    })
    .filter((g): g is number => g !== null)
    .sort((a, b) => a - b)
  return gaps.length >= 3 ? gaps[Math.floor((gaps.length - 1) / 2)] : null
}

// ------------------------------------------------------------------ sources --

export interface Registered {
  id: string
  label: string
  origin: string[]
  tier: Tier
  files: string[]
  run: string[]
  needs?: string
  staleAfterH?: number
}

export type Tone = 'green' | 'amber' | 'red' | 'cyan' | 'muted'

export interface Attempt {
  at: string
  run: RunLog
  step: StepLog
}

export interface SourceView {
  id: string
  label: string
  origin: string[]
  tier: Tier
  files: string[]
  scripts: string[]
  needs?: string
  state: SourceState | null
  // newest first
  attempts: Attempt[]
  lastChange: Attempt | null
  lastChangeAt: string | null
  // item counts of the successful runs, oldest first
  counts: { at: string; n: number }[]
  avgSeconds: number | null
  tone: Tone
  pill: string
  flags: Alert[]
}

export interface Alert {
  id: string
  tone: 'red' | 'amber' | 'muted'
  title: string
  text?: string | null
}

export const STATUS: Record<StepStatus, { label: string; tone: Tone }> = {
  ok: { label: 'À jour', tone: 'green' },
  partiel: { label: 'En partie', tone: 'amber' },
  rejete: { label: 'Rejeté', tone: 'amber' },
  echec: { label: 'En panne', tone: 'red' },
  saute: { label: 'Sauté', tone: 'muted' },
}
export const TIER_LABEL: Record<Tier, string> = { live: 'Toutes les 3 h', daily: 'Chaque jour', weekly: 'Chaque semaine' }
export const TIER_SHORT: Record<Tier, string> = { live: '3 h', daily: 'jour', weekly: 'semaine' }
export const TRIGGER: Record<string, string> = {
  schedule: 'planifié',
  workflow_dispatch: 'lancé à la main',
  agent: 'automatique',
  manuel: 'en local',
  test: 'test',
}

export const changes = (s: StepLog) => s.added + s.removed + s.changed
// fully, or with one of its origins down (`partiel`, its earlier items kept)
export const refreshed = (s: { status: StepStatus }) => s.status === 'ok' || s.status === 'partiel'
const secretMissing = (s: SourceState | null, needs?: string) => s?.status === 'saute' && !!needs && !!s.message?.includes(needs)

export function sourceViews(registry: Registered[], log: UpdatesFile, now: Date): SourceView[] {
  const known = new Set(registry.map((r) => r.id))
  // a source still in the log but gone from the registry keeps its line until the log forgets it
  const gone: Registered[] = Object.values(log.sources)
    .filter((s) => !known.has(s.id))
    .map((s) => ({ id: s.id, label: s.label, origin: s.origin ?? [], tier: s.tier, files: [], run: [] }))
  return [...registry, ...gone].map((r) => {
    const state = log.sources[r.id] ?? null
    const attempts = log.history.flatMap((run) => run.steps.filter((s) => s.id === r.id).map((step) => ({ at: run.at, run, step })))
    const done = attempts.filter((a) => refreshed(a.step))
    const lastChange = done.find((a) => changes(a.step) > 0) ?? null
    const lastChangeAt = state?.lastChange ?? lastChange?.at ?? null
    const avgSeconds = done.length ? Math.round(done.reduce((n, a) => n + a.step.seconds, 0) / done.length) : null
    const flags: Alert[] = []
    let tone: Tone = 'muted'
    let pill = 'Pas encore suivi'
    if (state) {
      tone = STATUS[state.status].tone
      pill = STATUS[state.status].label
      const times = state.failures > 1 ? ` (${state.failures} passages de suite)` : ''
      if (state.status === 'echec') flags.push({ id: r.id, tone: 'red', title: `En panne${times}`, text: state.message })
      if (state.status === 'partiel') flags.push({ id: r.id, tone: 'amber', title: 'À jour en partie : une de ses origines est en panne', text: state.message })
      if (state.status === 'rejete') flags.push({ id: r.id, tone: 'amber', title: `Données suspectes, version précédente gardée${times}`, text: state.message })
      if (secretMissing(state, r.needs)) {
        pill = 'Secret absent'
        flags.push({ id: r.id, tone: 'amber', title: `Sauté : le secret ${r.needs} manque au relevé` })
      } else if (state.status === 'saute' && !state.lastSuccess) {
        pill = 'Pas encore passé'
        const next = nextRefresh(r.tier, now)
        flags.push({ id: r.id, tone: 'muted', title: `Attend son premier passage${next ? ` (${relDay(next.at, now)} à ${clock(next.at)})` : ''}` })
      }
      const late = state.lastSuccess && now.getTime() - new Date(state.lastSuccess).getTime() > LATE_H[r.tier] * H
      if (late) flags.push({ id: r.id, tone: 'amber', title: `Pas rafraîchi depuis ${span(now.getTime() - new Date(state.lastSuccess!).getTime())}` })
      if (r.staleAfterH && state.lastSuccess) {
        const since = lastChangeAt ?? log.history[log.history.length - 1]?.at
        if (since && now.getTime() - new Date(since).getTime() > r.staleAfterH * H)
          flags.push({
            id: r.id,
            tone: 'amber',
            title: `Rien de neuf depuis ${span(now.getTime() - new Date(since).getTime())}`,
            text: `D’habitude, ça bouge au moins toutes les ${r.staleAfterH} h : la source renvoie peut-être une copie figée.`,
          })
      }
    } else {
      flags.push({ id: r.id, tone: 'muted', title: 'Nouvelle source, pas encore passée par le rafraîchissement automatique' })
    }
    return {
      id: r.id,
      label: state?.label ?? r.label,
      origin: r.origin.length ? r.origin : (state?.origin ?? []),
      tier: r.tier,
      files: r.files,
      scripts: r.run,
      needs: r.needs,
      state,
      attempts,
      lastChange,
      lastChangeAt,
      counts: done.map((a) => ({ at: a.at, n: a.step.count })).reverse(),
      avgSeconds,
      tone,
      pill,
      flags,
    }
  })
}

// ------------------------------------------------------------------ health --

interface Health {
  tone: 'green' | 'amber' | 'red'
  title: string
  alerts: (Alert & { label: string })[]
  stuck: number | null
}

export function health(views: SourceView[], log: UpdatesFile, now: Date): Health {
  const alerts = views.flatMap((v) => v.flags.map((f) => ({ ...f, label: v.label })))
  const lastAt = log.lastRun?.at
  const quiet = lastAt ? now.getTime() - new Date(lastAt).getTime() : null
  const stuck = quiet !== null && quiet > STUCK_H * H ? quiet : null
  const down = views.filter((v) => v.tone === 'red').length
  const red = alerts.filter((a) => a.tone === 'red').length + (stuck ? 1 : 0)
  const amber = alerts.filter((a) => a.tone === 'amber').length
  if (!lastAt) return { tone: 'amber', title: 'Aucun passage enregistré', alerts, stuck }
  if (red)
    return {
      tone: 'red',
      title: down ? `${down} source${down > 1 ? 's' : ''} en panne` : `Plus de passage depuis ${span(stuck ?? 0)}`,
      alerts,
      stuck,
    }
  if (amber) return { tone: 'amber', title: `${amber} point${amber > 1 ? 's' : ''} à surveiller`, alerts, stuck }
  return { tone: 'green', title: 'Tout roule', alerts, stuck }
}

export { span as ageSpan }
