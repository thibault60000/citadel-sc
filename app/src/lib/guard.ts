// the gate in front of every page, picture and api (src/proxy.ts): unwanted agents are turned away, a visitor asking
// for pages faster than a person reads gets a pause, pictures only show on the site itself. Search engines stay welcome
// (the site lives from them). Best effort on one server, with counters in process memory
import fs from 'node:fs'
import { siteRules, type LongLimits, type SiteRulesFile } from './site-rules'
import { APP_HEADER, appSignature, canonical, SIG_HEADER, TIME_HEADER } from 'citadelle-app/core/lib/sign'

type AgentRules = { refused: RegExp | null; paced: RegExp | null; scripts: RegExp | null; welcome: RegExp | null }

const pattern = (list?: string[]) => (list?.length ? new RegExp(list.join('|'), 'i') : null)

export const compileRules = (file: SiteRulesFile): AgentRules => ({
  refused: pattern(file.refuses),
  paced: pattern(file.mesures),
  scripts: pattern(file.scripts),
  welcome: pattern(file.bienvenus),
})

let compiled: AgentRules | undefined
const agentRules = () => (compiled ??= compileRules(siteRules()))

// agents that read a few pages for someone: welcome, on a shorter leash (the user agent can be forged)
export const isPaced = (ua: string, rules = agentRules()) => Boolean(rules.paced?.test(ua))
// search engines and link previews; a long pace only spares them once their address is checked (src/lib/crawler.ts)
export const isWelcome = (ua: string, rules = agentRules()) => Boolean(rules.welcome?.test(ua))

export type Verdict = { allow: true } | { allow: false; status: 403 | 429; reason: string; retryAfter?: number }

// files any visitor may read, agent or not: they say what is allowed or show a shared link (og/, any app may fetch
// it for a preview)
export const OPEN_PATHS = /^\/(og\/|[\w-]+\.txt$|\.well-known\/|sitemap(\.xml|\/)|manifest\.webmanifest|i18n\/|favicon\.ico|icon|apple-icon)/

// the desktop app (desktop/) asks for its data, a result's quick sheet and the search outside any page. Those calls
// are signed (src/lib/desktop/sign.ts) with a key of the site settings (site/garde.json "app"), within a few minutes of
// the server's clock; its latest version stays open to the plain header, so an old app still learns it must update
const APP_OPEN = /^\/api\/(fr|en|de|es|it)\/desktop\/latest$/
const APP_SIGNED = /^\/api\/(fr|en|de|es|it)\/(desktop|desktop\/info|search)$/
// seconds either way: a player's clock may drift, the app corrects it from the answer's date and asks again
const APP_SKEW = 600

const appKeys = () => siteRules().app?.cles ?? []

export async function appCall(url: URL, h: Headers, keys = appKeys(), now = Date.now()): Promise<boolean> {
  if (!h.get(APP_HEADER)) return false
  if (APP_OPEN.test(url.pathname)) return true
  if (!APP_SIGNED.test(url.pathname) || !keys.length) return false
  const time = Number(h.get(TIME_HEADER))
  if (!Number.isInteger(time) || Math.abs(now / 1000 - time) > APP_SKEW) return false
  const address = canonical(url.pathname, url.searchParams)
  // several keys while a new one replaces the old: apps built before the change keep working until they update
  for (const key of keys) if (sameSecret(h.get(SIG_HEADER), await appSignature(key, time, address))) return true
  return false
}

export function botVerdict(ua: string, rules = agentRules()): Verdict {
  if (rules.welcome?.test(ua) || rules.paced?.test(ua)) return { allow: true }
  if (!ua.trim()) return { allow: false, status: 403, reason: 'agent absent' }
  if (rules.refused?.test(ua)) return { allow: false, status: 403, reason: 'agent refusé' }
  if (rules.scripts?.test(ua)) return { allow: false, status: 403, reason: 'script' }
  return { allow: true }
}

// sliding windows per address; pages (and their data), pictures and api calls each have a separate pace
const LIMITS = {
  // a person browsing fast opens a page every couple of seconds; prefetches of visible links count too
  page: { max: 150, windowMs: 60_000 },
  // an agent reading for someone needs a handful of pages, not the whole site
  paced: { max: 40, windowMs: 60_000 },
  img: { max: 600, windowMs: 60_000 },
  api: { max: 60, windowMs: 60_000 },
  // the desktop app's whole data, kept on the player's computer: a couple of downloads per launch and language
  bundle: { max: 20, windowMs: 60 * 60_000 },
  // the search box asks once per word typed
  search: { max: 240, windowMs: 60_000 },
  // the router prefetches every link in view (a list of 300 ships), so it gets a wider pace
  prefetch: { max: 1200, windowMs: 60_000 },
  // wrong passwords on the private pages, a handful per quarter hour, then the door stays shut a while
  login: { max: 8, windowMs: 15 * 60_000 },
} as const
type Bucket = keyof typeof LIMITS

const hits = new Map<string, number[]>()
let sweep = 0

export function rateVerdict(ip: string, bucket: Bucket, now = Date.now()): Verdict {
  const { max, windowMs } = LIMITS[bucket]
  const key = `${bucket}|${ip}`
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (recent.length >= max) {
    hits.set(key, recent)
    return { allow: false, status: 429, reason: 'trop de requêtes', retryAfter: Math.ceil((windowMs - (now - recent[0])) / 1000) }
  }
  recent.push(now)
  hits.set(key, recent)
  // the map never grows past the visitors of each pace's window
  if (++sweep % 1000 === 0) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > LIMITS[k.split('|')[0] as Bucket].windowMs) hits.delete(k)
  return { allow: true }
}

// long paces: a script reading the whole site one page every few seconds stays under the minute's pace, a person
// does not read thousands of pages an hour. The real values are site settings (site/garde.json "limites"), so the
// public code does not tell a script how far it may go; these defaults only serve a copy run on the mocks
const LONG_DEFAULT: LongLimits = {
  page: { heure: 1200, jour: 5000 },
  api: { heure: 2000, jour: 8000 },
  paced: { heure: 400, jour: 1500 },
  // the prefetch header is easy to add: without a cap a script would read 1200 pages a minute under it
  prefetch: { heure: 8000, jour: 30000 },
  img: { heure: 8000, jour: 30000 },
}
const SPANS = { heure: 3600_000, jour: 86_400_000 } as const

// fixed windows that start with the address's first request: a count per address, not a list of times
const counts = new Map<string, { start: number; n: number }>()
let longSweep = 0
// changed since the last write (saveState below)
let dirty = false

export function longVerdict(ip: string, bucket: Bucket, now = Date.now(), limits = siteRules().limites ?? LONG_DEFAULT): Verdict {
  const caps = limits[bucket as keyof LongLimits]
  if (!caps) return { allow: true }
  let refused: Verdict = { allow: true }
  for (const span of ['heure', 'jour'] as const) {
    const max = caps[span]
    if (!max) continue
    const key = `${bucket}|${span}|${ip}`
    let c = counts.get(key)
    if (!c || now - c.start >= SPANS[span]) counts.set(key, (c = { start: now, n: 0 }))
    c.n += 1
    dirty = true
    // said once per window in the server's log, so the owner sees who got shut out
    if (c.n === max + 1) console.warn(`guard: ${ip} over ${max} (${bucket}, ${span})`)
    if (c.n > max) refused = { allow: false, status: 429, reason: 'trop de requêtes', retryAfter: Math.ceil((c.start + SPANS[span] - now) / 1000) }
  }
  if (++longSweep % 1000 === 0) for (const [k, v] of counts) if (now - v.start >= SPANS[k.split('|')[1] as keyof typeof SPANS]) counts.delete(k)
  return refused
}

// one person on IPv6 holds a whole /64 and may take a new address in it for each request: the /64 is the address
export function addressKey(ip: string): string {
  if (!ip.includes(':')) return ip
  if (/^::ffff:\d+\.\d+\.\d+\.\d+$/i.test(ip)) return ip.slice(7)
  const [head, tail] = ip.toLowerCase().split('::')
  const h = head ? head.split(':') : []
  const t = tail ? tail.split(':') : []
  const groups = tail === undefined ? h : [...h, ...Array<string>(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t]
  return `${groups
    .slice(0, 4)
    .map((g) => (parseInt(g, 16) || 0).toString(16))
    .join(':')}::/64`
}

// a link no person sees and robots.txt forbids (src/components/site-footer.tsx): real search engines never follow
// it, a crawler that takes every link does, and its address is shut out a day. The address is a site setting
const TRAP_DEFAULT = '/export'
export const trapPaths = (): string[] => siteRules().piege ?? [TRAP_DEFAULT]
const bans = new Map<string, number>()
const BAN_MS = 86_400_000

export const isBanned = (who: string, now = Date.now()) => (bans.get(who) ?? 0) > now
export function ban(who: string, now = Date.now()) {
  if (!isBanned(who, now)) console.warn(`guard: ${who} caught in the trap, refused for 24 h`)
  bans.set(who, now + BAN_MS)
  dirty = true
}

// long counts and bans outlive a deploy (several a day): kept in a file of a volume (GUARD_STATE_FILE), written every
// half minute when they changed. Without the variable (local runs, tests) they live in memory only
const STATE = process.env.GUARD_STATE_FILE

function loadState(file: string) {
  try {
    const s = JSON.parse(fs.readFileSync(/* turbopackIgnore: true */ file, 'utf8')) as {
      counts?: [string, { start: number; n: number }][]
      bans?: [string, number][]
    }
    for (const [k, v] of s.counts ?? []) counts.set(k, v)
    for (const [k, v] of s.bans ?? []) bans.set(k, v)
  } catch {
    // first start or a damaged file: counts start over
  }
}

function saveState(file: string) {
  if (!dirty) return
  dirty = false
  const now = Date.now()
  for (const [k, v] of bans) if (v <= now) bans.delete(k)
  for (const [k, v] of counts) if (now - v.start >= SPANS[k.split('|')[1] as keyof typeof SPANS]) counts.delete(k)
  try {
    fs.writeFileSync(/* turbopackIgnore: true */ `${file}.tmp`, JSON.stringify({ counts: [...counts], bans: [...bans] }))
    fs.renameSync(/* turbopackIgnore: true */ `${file}.tmp`, file)
  } catch (e) {
    console.warn(`guard: state not written (${String(e)})`)
  }
}

if (STATE) {
  loadState(STATE)
  setInterval(() => saveState(STATE), 30_000).unref()
}

// is this address already over its limit (without counting a new request)
export function overLimit(ip: string, bucket: Bucket, now = Date.now()): boolean {
  const { max, windowMs } = LIMITS[bucket]
  return (hits.get(`${bucket}|${ip}`) ?? []).filter((t) => now - t < windowMs).length >= max
}

export function bucketOf(path: string, prefetch: boolean): Bucket {
  // an organisation's logo and banner are pictures too (a directory shows dozens)
  if (path.startsWith('/img/') || /^\/api\/orgs\/[^/]+\/image$/.test(path)) return 'img'
  if (/^\/api\/([a-z]{2}\/)?search/.test(path)) return 'search'
  if (/^\/api\/[a-z]{2}\/desktop$/.test(path)) return 'bundle'
  if (path.startsWith('/api/')) return 'api'
  return prefetch ? 'prefetch' : 'page'
}

// hotlinking by another site, told by where the browser says the request comes from
export function hotlinked(path: string, fetchSite: string | null, referer: string | null, host: string | null): boolean {
  if (!path.startsWith('/img/')) return false
  if (fetchSite === 'cross-site') return true
  if (!referer || !host) return false
  try {
    const from = new URL(referer).host
    return from !== host && from !== 'citadelsc.com' && !from.endsWith('.citadelsc.com')
  } catch {
    return false
  }
}

// constant time comparison of two secrets (password, token), so timing does not hint how much matched
export function sameSecret(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false
  const x = new TextEncoder().encode(a)
  const y = new TextEncoder().encode(b)
  let diff = x.length ^ y.length
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) diff |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diff === 0
}
