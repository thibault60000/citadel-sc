// backup file of the player's data (localStorage and two cookies), to move it or restore it; browser only
import { LANG_COOKIE } from '../i18n/config'
import { DASH_COOKIE, HOME_COOKIE } from './dashboard/model'
import { VIEW_COOKIE } from './static-lists'
import { LAYOUT_KEY } from './layout'

export type BackupGroup = 'fleet' | 'cart' | 'compare' | 'timers' | 'mining' | 'dashboard' | 'prefs'

interface Spec {
  // exact keys, plus prefixes matching every key (one per page layout)
  keys: string[]
  prefixes?: string[]
  cookies?: string[]
}

const GROUPS: Record<BackupGroup, Spec> = {
  fleet: {
    keys: [
      'citadelle.fleet.v1',
      'citadelle.armada.v1',
      'citadelle.cargo.v1',
      'citadelle.hangar.v1',
      'citadelle.fleet.owner',
      'citadelle.ccu.v1',
      'citadelle.wikelo.v1',
      'citadelle.blueprints.v1',
      'citadelle.armors.v1',
    ],
  },
  cart: { keys: ['citadelle.cart.v1', 'citadelle.cart.prefs.v1'] },
  compare: { keys: ['citadelle.compare.v1'] },
  timers: { keys: ['lc-timers', 'lc-timer-custom', 'lc-timer-over', 'lc-timer-pins', 'lc-timer-alerts', 'lc-timer-sync', 'lc-timer-watch'] },
  mining: { keys: ['lc-mining-setups', 'lc-refining'] },
  dashboard: { keys: [], prefixes: [LAYOUT_KEY], cookies: [DASH_COOKIE, HOME_COOKIE] },
  prefs: { keys: ['lc-pins', 'lc-folds', 'lc-theme', 'lc-vue', 'lc-prix-periode', 'citadelle:upgrade-view'], cookies: [LANG_COOKIE, VIEW_COOKIE] },
}

export const ALL_GROUPS = Object.keys(GROUPS) as BackupGroup[]

interface BackupFile {
  app: 'la-citadelle'
  version: 1
  at: string
  local: Record<string, string>
  cookies: Record<string, string>
}

const MAX_VALUE = 500_000
// the board's alphabet, so a value cannot close and start another cookie
const COOKIE_VALUE = /^[A-Za-z0-9._~-]*$/

const wanted = (groups: BackupGroup[]) => groups.map((g) => GROUPS[g])
// synced with the account; fleet includes CCU chains, Wikelo progress and owned blueprints
// the cart and the comparison are short lived, so not synced
export const SYNC_GROUPS: BackupGroup[] = ['fleet', 'prefs', 'dashboard', 'timers', 'mining']
// never synced: the old hangar (already in the fleet), the share name, the cargo plan and running timers (short lived),
// and alert settings (they depend on this device's notifications)
const NOT_SYNCED = new Set(['citadelle.hangar.v1', 'citadelle.fleet.owner', 'citadelle.cargo.v1', 'lc-timers', 'lc-timer-alerts'])
export const isSyncKey = (key: string) => !NOT_SYNCED.has(key) && allowedKey(key, wanted(SYNC_GROUPS))
export const isSyncCookie = (name: string) => allowedCookie(name, wanted(SYNC_GROUPS))
function allowedKey(key: string, specs: Spec[]) {
  return specs.some((s) => s.keys.includes(key) || s.prefixes?.some((p) => key.startsWith(p)))
}
function allowedCookie(name: string, specs: Spec[]) {
  return specs.some((s) => s.cookies?.includes(name))
}

function readCookie(name: string): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
  return m ? m[1] : null
}

export function collect(groups: BackupGroup[]): BackupFile {
  const specs = wanted(groups)
  const local: Record<string, string> = {}
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i)
      const value = key ? localStorage.getItem(key) : null
      if (key && value !== null && allowedKey(key, specs)) local[key] = value
    }
  } catch {
    // storage blocked, so an empty file
  }
  const cookies: Record<string, string> = {}
  for (const s of specs)
    for (const name of s.cookies ?? []) {
      const v = readCookie(name)
      if (v) cookies[name] = v
    }
  return { app: 'la-citadelle', version: 1, at: new Date().toISOString(), local, cookies }
}

// clears this device (a shared computer); the account's copy is untouched
export function wipeSynced() {
  const specs = wanted(ALL_GROUPS)
  try {
    for (const key of Object.keys(collect(ALL_GROUPS).local)) localStorage.removeItem(key)
  } catch {
    // storage blocked, nothing to clear
  }
  for (const s of specs) for (const name of s.cookies ?? []) document.cookie = `${name}=; path=/; max-age=0; samesite=lax`
}

export const isEmpty = (f: BackupFile) => !Object.keys(f.local).length && !Object.keys(f.cookies).length

// accepts only the groups' keys and text of a sane size; null when the file is not ours
export function restore(raw: unknown, groups: BackupGroup[]): number | null {
  if (!raw || typeof raw !== 'object') return null
  const f = raw as Partial<BackupFile>
  if (f.app !== 'la-citadelle' || f.version !== 1) return null
  const specs = wanted(groups)
  let n = 0
  for (const [key, value] of Object.entries(f.local && typeof f.local === 'object' ? f.local : {})) {
    if (typeof value !== 'string' || value.length > MAX_VALUE || !allowedKey(key, specs)) continue
    try {
      localStorage.setItem(key, value)
      n += 1
    } catch {
      // full storage
    }
  }
  for (const [name, value] of Object.entries(f.cookies && typeof f.cookies === 'object' ? f.cookies : {})) {
    if (typeof value !== 'string' || value.length > 4000 || !COOKIE_VALUE.test(value) || !allowedCookie(name, specs)) continue
    document.cookie = `${name}=${value}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`
    n += 1
  }
  return n
}
