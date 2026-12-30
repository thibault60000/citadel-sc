// CCU chains of « Ma flotte ». Pure, shared by the browser store and the tests; money in cents so sums never drift
//
// estimates follow the store's rule as far as it shows: a pledge is worth its ship's regular price, and an upgrade
// costs the target's listed price (warbond if any) minus that value. The store's cart has the last word, so every
// figure is an estimate the player can overwrite with what they paid

export interface CcuStart {
  slug: string
  // cents, null = the listed price
  paid: number | null
  warbond: boolean
  done: boolean
  // the starting pledge has lifetime insurance, which every upgrade of the chain keeps
  lti?: boolean
}

export interface CcuStep {
  id: string
  slug: string
  paid: number | null
  warbond: boolean
  done: boolean
}

export interface CcuChain {
  id: string
  name: string
  start: CcuStart
  steps: CcuStep[]
  // null = no goal yet
  target: string | null
  created: string
}

// an upgrade the player holds, both ships optional; in reserve until applied to a hangar pledge
export interface OwnedUpgrade {
  id: string
  from: string | null
  to: string | null
  // cents, null = unknown
  paid: number | null
  warbond: boolean
  applied: boolean
  note: string
  added: string
}

export interface CcuState {
  v: 1
  chains: CcuChain[]
  upgrades: OwnedUpgrade[]
}

// cents: regular, warbond, and the ship sheet's msrp
export interface ShipPrice {
  std: number | null
  wb: number | null
  msrp: number | null
}
export type Prices = Record<string, ShipPrice>

// store ship sold with lifetime insurance, as the chain planner offers it (cents)
export interface LtiStart {
  slug: string
  name: string
  cents: number
  warbond: boolean
  url: string
  // on sale at the last scan, else `lastSeen` is the last day it was seen
  live: boolean
  lastSeen: string
}

// cheapest LTI start on sale now, else the cheapest ever seen, so the player still gets an idea of the cost
export function cheapestLti(list: LtiStart[]): LtiStart | null {
  const pool = list.some((o) => o.live) ? list.filter((o) => o.live) : list
  return [...pool].sort((a, b) => a.cents - b.cents || b.lastSeen.localeCompare(a.lastSeen) || a.slug.localeCompare(b.slug))[0] ?? null
}

export const newId = () => Math.random().toString(36).slice(2, 10)
export const cents = (dollars: number | null | undefined): number | null => (dollars == null || !Number.isFinite(dollars) ? null : Math.round(dollars * 100))

// regular store price, else the ship sheet's msrp
export const worth = (slug: string, p: Prices): number | null => p[slug]?.std ?? p[slug]?.msrp ?? null

// prices show in euros for these languages, in dollars elsewhere
const EURO_LANGS = new Set(['fr', 'de', 'es', 'it'])
export const readsInEuros = (lang: string, eur: { rate: number } | null | undefined): boolean => EURO_LANGS.has(lang) && Boolean(eur && eur.rate > 0)
interface ReaderPrice {
  // whole euros (store dollars at the reference rate, an estimate) or dollars with cents
  amount: number
  currency: 'EUR' | 'USD'
}
// dollars when no rate is known
export function readerPrice(cents: number | null, lang: string, eur: { rate: number } | null | undefined): ReaderPrice | null {
  if (cents == null) return null
  if (readsInEuros(lang, eur)) return { amount: Math.round((cents / 100) * eur!.rate), currency: 'EUR' }
  return { amount: cents / 100, currency: 'USD' }
}

// current store price, warbond when asked for and available
function listed(slug: string, warbond: boolean, p: Prices): number | null {
  const wb = p[slug]?.wb
  return warbond && wb != null ? wb : worth(slug, p)
}

interface Estimate {
  cents: number | null
  // why there is no figure, or a caveat
  note: 'unknown' | 'down' | 'no-warbond' | null
}

// listed price of the new ship minus the value of `from`
/** @public used by the data repo (la-citadelle-donnees) */
export function stepEstimate(from: string, step: { slug: string; warbond: boolean }, p: Prices): Estimate {
  const a = worth(from, p)
  const b = worth(step.slug, p)
  if (a == null || b == null) return { cents: null, note: 'unknown' }
  if (b < a) return { cents: null, note: 'down' }
  const price = listed(step.slug, step.warbond, p)!
  return { cents: Math.max(price - a, 0), note: step.warbond && p[step.slug]?.wb == null ? 'no-warbond' : null }
}

export const startCost = (c: CcuChain, p: Prices): number | null => c.start.paid ?? listed(c.start.slug, c.start.warbond, p)

// where a bought upgrade is applied (its pledge list menu says « Apply Upgrade »)
export const RSI_HANGAR_URL = 'https://robertsspaceindustries.com/en/account/pledges'
// where upgrades are bought (the « Ship Upgrades » tool)
export const RSI_STORE_URL = 'https://robertsspaceindustries.com/en/pledge'

// value added by the upgrade in cents, null when either ship has no price
export function gap(from: string, to: string, p: Prices): number | null {
  const a = worth(from, p)
  const b = worth(to, p)
  return a == null || b == null ? null : b - a
}

// warbond discount in cents, null when there is none
export function warbondOff(slug: string, p: Prices): number | null {
  const x = p[slug]
  return x?.wb != null && x.std != null && x.wb < x.std ? x.std - x.wb : null
}

// worth no less than `from` and no more than `to` (unpriced ships are excluded); `to` null = end of the chain
export function fitsBetween(slug: string, from: string, to: string | null, p: Prices): boolean {
  const v = worth(slug, p)
  const lo = worth(from, p)
  if (v == null || lo == null || v < lo) return false
  if (to == null) return true
  const hi = worth(to, p)
  return hi != null && v <= hi
}

// first item not done (0 = start, i = step i - 1), null when all are done
export function focus(c: CcuChain): number | null {
  if (!c.start.done) return 0
  const i = c.steps.findIndex((s) => !s.done)
  return i < 0 ? null : i + 1
}

interface StepRow {
  step: CcuStep
  from: string
  estimate: Estimate
  // cents, typed amount else the estimate
  cost: number | null
}

interface Totals {
  rows: StepRow[]
  complete: boolean
  // cents, whole chain and the part already done
  total: number
  spent: number
  // estimates of the steps not done yet
  left: number
  // final ship, its value, and the saving against buying it at its regular price
  last: string
  value: number | null
  saving: number | null
  doneSteps: number
}

export function totals(c: CcuChain, p: Prices): Totals {
  const first = startCost(c, p)
  let from = c.start.slug
  let total = first ?? 0
  let spent = c.start.done ? (first ?? 0) : 0
  let complete = first != null
  const rows: StepRow[] = c.steps.map((step) => {
    const estimate = stepEstimate(from, step, p)
    const cost = step.paid ?? estimate.cents
    if (cost == null) complete = false
    total += cost ?? 0
    if (step.done) spent += cost ?? 0
    const row = { step, from, estimate, cost }
    from = step.slug
    return row
  })
  const value = worth(from, p)
  return {
    rows,
    complete,
    total,
    spent,
    left: Math.max(total - spent, 0),
    last: from,
    value,
    saving: value != null && complete ? value - total : null,
    doneSteps: c.steps.filter((s) => s.done).length,
  }
}

// ------------------------------------------------------------ proposals --

interface Deal {
  slug: string
  // cents
  wb: number
  std: number
  off: number
}

// ships with a warbond upgrade that really costs less than the regular price
export function deals(p: Prices): Deal[] {
  return Object.entries(p)
    .flatMap(([slug, x]) => (x.wb != null && x.std != null && x.wb < x.std ? [{ slug, wb: x.wb, std: x.std, off: x.std - x.wb }] : []))
    .sort((a, b) => a.std - b.std || a.slug.localeCompare(b.slug))
}

export interface Proposal {
  // all warbond except a last regular step to the goal
  steps: { slug: string; warbond: boolean; cents: number }[]
  // cents, and the saving against regular prices
  cost: number
  saving: number
}

// warbond rungs from `from` toward `goal` (or as high as they go), each worth more than the last and keeping its discount
// a goal without a warbond gets a final regular step; null when no warbond rung is above the ship
export function climb(from: string, goal: string | null, p: Prices): Proposal | null {
  const v0 = worth(from, p)
  if (v0 == null) return null
  const vGoal = goal ? worth(goal, p) : null
  if (goal && vGoal != null && vGoal < v0) return null
  const rungs = deals(p).filter((d) => d.std > v0 && d.slug !== from && (vGoal == null || d.std <= vGoal))
  // one rung per value; the smaller discount loses
  const best = new Map<number, Deal>()
  for (const d of rungs) {
    const k = best.get(d.std)
    if (!k || d.off > k.off || (d.off === k.off && d.slug < k.slug)) best.set(d.std, d)
  }
  const ladder = [...best.values()].sort((a, b) => a.std - b.std)
  const steps: Proposal['steps'] = []
  let at = v0
  let saving = 0
  let cost = 0
  for (const d of ladder) {
    steps.push({ slug: d.slug, warbond: true, cents: d.wb - at })
    cost += d.wb - at
    saving += d.off
    at = d.std
  }
  if (goal && goal !== from && vGoal != null && vGoal >= at && goal !== ladder[ladder.length - 1]?.slug) {
    const price = listed(goal, true, p)!
    const wb = p[goal]?.wb
    const step = Math.max(price - at, 0)
    steps.push({ slug: goal, warbond: wb != null, cents: step })
    cost += step
    if (wb != null && p[goal].std != null && wb < p[goal].std!) saving += p[goal].std! - wb
  }
  return steps.length ? { steps, cost, saving } : null
}

// starting from nothing: the cheapest ship, then the warbond climb from it
export function starter(p: Prices): { slug: string; cents: number; climb: Proposal } | null {
  const entries = Object.keys(p)
    .map((slug) => ({ slug, v: worth(slug, p) }))
    .filter((e): e is { slug: string; v: number } => e.v != null && e.v > 0 && p[e.slug].std != null)
    .sort((a, b) => a.v - b.v || a.slug.localeCompare(b.slug))
  for (const e of entries) {
    const up = climb(e.slug, null, p)
    if (up) return { slug: e.slug, cents: e.v, climb: up }
  }
  return null
}

// ------------------------------------------------------------ read back --

const bool = (v: unknown) => v === true
const money = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : null)

function cleanStep(s: unknown): CcuStep | null {
  if (!s || typeof s !== 'object') return null
  const x = s as Partial<CcuStep>
  if (typeof x.slug !== 'string' || !x.slug) return null
  return { id: typeof x.id === 'string' && x.id ? x.id : newId(), slug: x.slug, paid: money(x.paid), warbond: bool(x.warbond), done: bool(x.done) }
}

// keep steps whose ship left the catalogue, dropping them would silently change the totals
function cleanChain(c: unknown): CcuChain | null {
  if (!c || typeof c !== 'object') return null
  const x = c as Partial<CcuChain>
  const st = x.start
  if (!st || typeof st !== 'object' || typeof st.slug !== 'string' || !st.slug) return null
  return {
    id: typeof x.id === 'string' && x.id ? x.id : newId(),
    name: typeof x.name === 'string' ? x.name.slice(0, 60) : '',
    start: { slug: st.slug, paid: money(st.paid), warbond: bool(st.warbond), done: bool(st.done), ...(bool(st.lti) ? { lti: true } : {}) },
    steps: (Array.isArray(x.steps) ? x.steps : []).map(cleanStep).filter((s): s is CcuStep => Boolean(s)),
    target: typeof x.target === 'string' && x.target ? x.target : null,
    created: typeof x.created === 'string' ? x.created : new Date().toISOString(),
  }
}

function cleanUpgrade(u: unknown): OwnedUpgrade | null {
  if (!u || typeof u !== 'object') return null
  const x = u as Partial<OwnedUpgrade>
  const slug = (v: unknown) => (typeof v === 'string' && v ? v : null)
  const from = slug(x.from)
  const to = slug(x.to)
  // an upgrade with neither ship carries nothing readable
  if (!from && !to) return null
  return {
    id: typeof x.id === 'string' && x.id ? x.id : newId(),
    from,
    to,
    paid: money(x.paid),
    warbond: bool(x.warbond),
    applied: bool(x.applied),
    note: typeof x.note === 'string' ? x.note.slice(0, 80) : '',
    added: typeof x.added === 'string' ? x.added : new Date().toISOString(),
  }
}

export const cleanCcu = (v: unknown): CcuState => {
  const o = v && typeof v === 'object' ? (v as Partial<CcuState>) : {}
  const chains = Array.isArray(o.chains) ? o.chains : []
  const upgrades = Array.isArray(o.upgrades) ? o.upgrades : []
  return {
    v: 1,
    chains: chains.map(cleanChain).filter((c): c is CcuChain => Boolean(c)),
    upgrades: upgrades
      .slice(0, 200)
      .map(cleanUpgrade)
      .filter((u): u is OwnedUpgrade => Boolean(u)),
  }
}

// regular price gap between its two ships, null when one is missing or unpriced
export const upgradeValue = (u: OwnedUpgrade, p: Prices): number | null => (u.from && u.to ? gap(u.from, u.to, p) : null)
// value minus paid, null when either is unknown
export function upgradeSaving(u: OwnedUpgrade, p: Prices): number | null {
  const v = upgradeValue(u, p)
  return v == null || u.paid == null ? null : v - u.paid
}

interface OwnedTotals {
  count: number
  reserve: number
  applied: number
  // cents, over upgrades with a known price
  paid: number
  // known values in total and for those still in reserve
  value: number
  reserveValue: number
  reservePaid: number
  // value minus paid, where both are known
  saved: number
  // count without a figure yet (missing ship or price)
  unknown: number
}

export function ownedTotals(list: OwnedUpgrade[], p: Prices): OwnedTotals {
  const t: OwnedTotals = { count: list.length, reserve: 0, applied: 0, paid: 0, value: 0, reserveValue: 0, reservePaid: 0, saved: 0, unknown: 0 }
  for (const u of list) {
    const v = upgradeValue(u, p)
    const s = upgradeSaving(u, p)
    if (u.applied) t.applied += 1
    else {
      t.reserve += 1
      t.reserveValue += v ?? 0
      t.reservePaid += u.paid ?? 0
    }
    t.paid += u.paid ?? 0
    t.value += v ?? 0
    t.saved += s ?? 0
    if (v == null || u.paid == null) t.unknown += 1
  }
  return t
}
