// browser side of account sync; data stays local (as in src/lib/backup.ts) and a signed-in player's copy is merged
// with the account so other devices share it. Local first, and nothing runs without an account (no flag, no request)
import { useEffect, useState, useSyncExternalStore } from 'react'
import { collect, isSyncCookie, isSyncKey, restore, SYNC_GROUPS } from '../backup'
import { cleanDoc, mergeValue, type Entry, type SyncDoc } from './doc'

export const FLAG = 'citadelle.account.v1'
const STATE = 'citadelle.sync.v1'
const COOKIE = 'cookie:'

type SyncState = 'off' | 'idle' | 'syncing' | 'ok' | 'error'
interface SyncStatus {
  state: SyncState
  at: string | null
}

let status: SyncStatus = { state: 'off', at: null }
const listeners = new Set<() => void>()
const setStatus = (next: SyncStatus) => {
  status = next
  listeners.forEach((l) => l())
}
const SERVER_STATUS: SyncStatus = { state: 'off', at: null }
export const useSyncStatus = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => status,
    () => SERVER_STATUS,
  )

// signed-in flag, set on return from Discord and cleared on sign out
// read after mount since it lives in this browser, so null until then
export function useAccountOn(): boolean | null {
  const [on, setOn] = useState<boolean | null>(null)
  useEffect(() => {
    setOn(accountOn())
    const again = () => setOn(accountOn())
    window.addEventListener('citadelle:account', again)
    return () => window.removeEventListener('citadelle:account', again)
  }, [])
  return on
}

// goes through Discord and the account page (which picks up the session), then back to this page
export async function startDiscordSignIn(returnTo: string): Promise<boolean> {
  try {
    const back = /^\/(?!\/)/.test(returnTo) ? returnTo : '/'
    const res = await fetch('/api/auth/sign-in/social', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ provider: 'discord', callbackURL: `/account?back=${encodeURIComponent(back)}`, errorCallbackURL: '/account' }),
    })
    const { url } = (await res.json()) as { url?: string }
    if (!url) return false
    location.assign(url)
    return true
  } catch {
    return false
  }
}

// menu pseudo, stored at sign in so the menu never asks the server
const NAME = 'citadelle.account.name'
export const accountName = () => {
  try {
    return localStorage.getItem(NAME) ?? ''
  } catch {
    return ''
  }
}
export const rememberName = (name: string) => {
  try {
    localStorage.setItem(NAME, name)
  } catch {
    // storage blocked
  }
}

export const accountOn = () => {
  try {
    return localStorage.getItem(FLAG) === '1'
  } catch {
    return false
  }
}
export function setAccountOn(on: boolean) {
  try {
    if (on) localStorage.setItem(FLAG, '1')
    else {
      localStorage.removeItem(FLAG)
      localStorage.removeItem(STATE)
      localStorage.removeItem(NAME)
    }
  } catch {
    // storage blocked, so no sync
  }
}

interface Local {
  // values at the last sync and as last seen; `dirty` maps a key to when it changed since
  base: Record<string, string>
  seen: Record<string, string>
  dirty: Record<string, string>
  version: number
}
const readLocal = (): Local => {
  try {
    const x = JSON.parse(localStorage.getItem(STATE) ?? 'null')
    if (x && typeof x === 'object') return { base: x.base ?? {}, seen: x.seen ?? {}, dirty: x.dirty ?? {}, version: Number(x.version) || 0 }
  } catch {
    // unreadable, so start over; the merge keeps both sides
  }
  return { base: {}, seen: {}, dirty: {}, version: 0 }
}
const writeLocal = (s: Local) => {
  try {
    localStorage.setItem(STATE, JSON.stringify(s))
  } catch {
    // full storage
  }
}

// backup file as one flat map, cookies prefixed
function current(): Record<string, string> {
  const f = collect(SYNC_GROUPS)
  const flat: Record<string, string> = {}
  for (const [k, v] of Object.entries(f.local)) if (isSyncKey(k)) flat[k] = v
  for (const [n, v] of Object.entries(f.cookies)) if (isSyncCookie(n)) flat[COOKIE + n] = v
  return flat
}
const flatten = (d: SyncDoc): Record<string, Entry> => {
  const flat: Record<string, Entry> = { ...d.local }
  for (const [n, e] of Object.entries(d.cookies)) flat[COOKIE + n] = e
  return flat
}
const unflatten = (flat: Record<string, Entry>): SyncDoc => {
  const doc: SyncDoc = { v: 1, local: {}, cookies: {} }
  for (const [k, e] of Object.entries(flat)) {
    if (k.startsWith(COOKIE)) doc.cookies[k.slice(COOKIE.length)] = e
    else doc.local[k] = e
  }
  return doc
}

// both sides and what each changed since the last sync -> the document both keep
export function mergeFlat(cur: Record<string, string>, remote: Record<string, Entry>, local: Local, now: string): Record<string, Entry> {
  const first = !Object.keys(local.base).length
  const out: Record<string, Entry> = {}
  for (const k of new Set([...Object.keys(cur), ...Object.keys(remote)])) {
    const l = cur[k]
    const r = remote[k]
    if (r === undefined) out[k] = { value: l, at: local.dirty[k] ?? now }
    else if (l === undefined || l === r.value) out[k] = r
    else {
      const mine = local.dirty[k]
      const theirs = r.value !== local.base[k]
      if (!mine) out[k] = r
      else if (!theirs) out[k] = { value: l, at: mine }
      // both changed: lists are combined, otherwise the newer wins (the account's copy on a first sync)
      else out[k] = { value: mergeValue(k, l, r.value, !first && mine > r.at), at: now }
    }
  }
  return out
}

const allow = (k: string) => k.length < 200

function reloadOnce(): boolean {
  try {
    const last = Number(sessionStorage.getItem('citadelle.sync.reload')) || 0
    if (Date.now() - last < 60_000) return false
    sessionStorage.setItem('citadelle.sync.reload', String(Date.now()))
    return true
  } catch {
    return false
  }
}

// erases here and in the account by setting each key empty (every store reads that as its default), so it
// syncs like any change and reaches the other devices
export async function eraseKeys(keys: string[], reload: boolean): Promise<void> {
  try {
    for (const k of keys) {
      localStorage.setItem(k, '')
      window.dispatchEvent(new StorageEvent('storage', { key: k }))
    }
  } catch {
    // storage blocked, nothing to erase
  }
  await syncNow()
  if (reload) location.reload()
}

// owner of this browser's data, so a second account signing in does not get the first one's data unasked
const UID = 'citadelle.account.uid'
export const lastUser = () => {
  try {
    return localStorage.getItem(UID)
  } catch {
    return null
  }
}
export const rememberUser = (id: string) => {
  try {
    localStorage.setItem(UID, id)
  } catch {
    // storage blocked
  }
}
export const hasSyncedData = () => Object.keys(current()).length > 0
// shown on the account page
export const syncedValues = current
let running: Promise<void> | null = null
let again = false

async function once(): Promise<'ok' | 'conflict' | 'signin'> {
  const res = await fetch('/api/account/data', { cache: 'no-store' })
  if (res.status === 401 || res.status === 404) return 'signin'
  if (!res.ok) throw new Error(String(res.status))
  const { doc, version } = (await res.json()) as { doc: SyncDoc; version: number }
  const remote = flatten(cleanDoc(doc, allow, allow))
  const now = new Date().toISOString()
  const local = readLocal()
  const cur = current()
  // local changes since the last sync, dated now
  for (const [k, v] of Object.entries(cur)) if (local.seen[k] !== v) local.dirty[k] = local.dirty[k] ?? now
  const merged = mergeFlat(cur, remote, local, now)
  const values = Object.fromEntries(Object.entries(merged).map(([k, e]) => [k, e.value]))

  // browser first, with what only the account held
  const changed = Object.keys(values).filter((k) => values[k] !== cur[k])
  if (changed.length) {
    const file = { app: 'la-citadelle', version: 1, at: now, local: {} as Record<string, string>, cookies: {} as Record<string, string> }
    for (const k of changed) {
      if (k.startsWith(COOKIE)) file.cookies[k.slice(COOKIE.length)] = values[k]
      else file.local[k] = values[k]
    }
    restore(file, SYNC_GROUPS)
    // values the browser refused are not pushed and must not trigger another reload
    const after = current()
    for (const k of changed) {
      if (after[k] === values[k]) continue
      values[k] = after[k] ?? values[k]
      if (remote[k]) merged[k] = remote[k]
      else delete merged[k]
    }
    const applied = changed.filter((k) => after[k] === merged[k]?.value)
    // stores reread their key; settings (theme, mode...) apply on the next paint
    for (const k of applied) if (!k.startsWith(COOKIE)) window.dispatchEvent(new StorageEvent('storage', { key: k }))
    // at most one reload a minute
    if (applied.some((k) => !/^citadelle\.(fleet|ccu|wikelo)/.test(k)) && reloadOnce()) setTimeout(() => location.reload(), 300)
  }
  // then the account, only when something is new
  const same = Object.keys(merged).length === Object.keys(remote).length && Object.entries(merged).every(([k, e]) => remote[k]?.value === e.value)
  let next = version
  if (!same) {
    const put = await fetch('/api/account/data', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ doc: unflatten(merged), version }),
      keepalive: JSON.stringify(merged).length < 60_000,
    })
    if (put.status === 409) return 'conflict'
    if (put.status === 401) return 'signin'
    if (!put.ok) throw new Error(String(put.status))
    next = ((await put.json()) as { version: number }).version
  }
  writeLocal({ base: values, seen: values, dirty: {}, version: next })
  return 'ok'
}

// one sync at a time; a change during one queues another
function syncNow(): Promise<void> {
  if (!accountOn()) return Promise.resolve()
  if (running) {
    again = true
    return running
  }
  setStatus({ state: 'syncing', at: status.at })
  running = (async () => {
    try {
      let r = await once()
      if (r === 'conflict') r = await once()
      if (r === 'signin') {
        setAccountOn(false)
        setStatus({ state: 'off', at: null })
      } else setStatus({ state: r === 'ok' ? 'ok' : 'error', at: new Date().toISOString() })
    } catch {
      setStatus({ state: 'error', at: status.at })
    } finally {
      running = null
      if (again) {
        again = false
        void syncNow()
      }
    }
  })()
  return running
}

// syncs now, a few seconds after each local change, when the tab comes back, and every minute
export function startSync(): () => void {
  if (!accountOn()) {
    setStatus({ state: 'off', at: null })
    return () => {}
  }
  setStatus({ state: 'idle', at: status.at })
  let timer: ReturnType<typeof setTimeout> | undefined
  const soon = () => {
    clearTimeout(timer)
    timer = setTimeout(() => void syncNow(), 6000)
  }
  const visible = () => document.visibilityState === 'visible' && void syncNow()
  const hide = () => document.visibilityState === 'hidden' && void syncNow()
  void syncNow()
  window.addEventListener('citadelle:write', soon)
  document.addEventListener('visibilitychange', visible)
  document.addEventListener('visibilitychange', hide)
  const every = setInterval(() => document.visibilityState === 'visible' && void syncNow(), 60_000)
  return () => {
    clearTimeout(timer)
    clearInterval(every)
    window.removeEventListener('citadelle:write', soon)
    document.removeEventListener('visibilitychange', visible)
    document.removeEventListener('visibilitychange', hide)
  }
}
