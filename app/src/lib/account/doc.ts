// account copy of the backup keys (src/lib/backup.ts), each with its last change
// shared by the browser (merge) and the server (size and shape checks), so no browser API here

export interface Entry {
  value: string
  // ISO date, from the device that made the change
  at: string
}
export interface SyncDoc {
  v: 1
  local: Record<string, Entry>
  cookies: Record<string, Entry>
}

export const EMPTY_DOC: SyncDoc = { v: 1, local: {}, cookies: {} }
// a device's copy is a few kilobytes; this stops anything else from filling the database
export const MAX_DOC = 256_000
const MAX_VALUE = 500_000

const isEntry = (e: unknown): e is Entry => Boolean(e) && typeof e === 'object' && typeof (e as Entry).value === 'string' && typeof (e as Entry).at === 'string'

// keeps only well formed entries with allowed keys
export function cleanDoc(raw: unknown, allowedKey: (k: string) => boolean, allowedCookie: (n: string) => boolean): SyncDoc {
  if (!raw || typeof raw !== 'object') return EMPTY_DOC
  const x = raw as Partial<SyncDoc>
  const pick = (m: unknown, ok: (k: string) => boolean) => {
    const out: Record<string, Entry> = {}
    if (m && typeof m === 'object')
      for (const [k, e] of Object.entries(m)) if (ok(k) && isEntry(e) && e.value.length <= MAX_VALUE) out[k] = { value: e.value, at: e.at }
    return out
  }
  return { v: 1, local: pick(x.local, allowedKey), cookies: pick(x.cookies, allowedCookie) }
}

// ------------------------------------------------------------------ merge --
// when two devices changed the same key since they last synced, lists are combined instead of one side winning

const parse = (s: string): Record<string, unknown> | null => {
  try {
    const v = JSON.parse(s)
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null
  } catch {
    return null
  }
}
const idOf = (x: unknown) => (x && typeof x === 'object' && typeof (x as { id?: unknown }).id === 'string' ? (x as { id: string }).id : null)

// union by id; the preferred side wins for items present on both
function byId(preferred: unknown, other: unknown): unknown[] {
  const a = Array.isArray(preferred) ? preferred : []
  const b = Array.isArray(other) ? other : []
  const seen = new Set(a.map(idOf).filter(Boolean))
  return [
    ...a,
    ...b.filter((x) => {
      const id = idOf(x)
      return !id || !seen.has(id)
    }),
  ]
}

type Merger = (p: Record<string, unknown>, o: Record<string, unknown>) => Record<string, unknown>
const MERGERS: Record<string, Merger | undefined> = {
  'citadelle.fleet.v1': (p, o) => ({ ...o, ...p, ships: byId(p.ships, o.ships) }),
  'citadelle.armada.v1': (p, o) => ({ ...o, ...p, scenes: byId(p.scenes, o.scenes) }),
  'citadelle.ccu.v1': (p, o) => ({ ...o, ...p, chains: byId(p.chains, o.chains), upgrades: byId(p.upgrades, o.upgrades) }),
  // highest count of each item, every followed contract, the earliest hand-in date
  'citadelle.wikelo.v1': (p, o) => {
    const inv: Record<string, number> = {}
    for (const m of [o.inv, p.inv]) for (const [k, n] of Object.entries((m ?? {}) as Record<string, number>)) inv[k] = Math.max(inv[k] ?? 0, Number(n) || 0)
    const done: Record<string, string> = { ...((o.done ?? {}) as Record<string, string>) }
    for (const [k, d] of Object.entries((p.done ?? {}) as Record<string, string>)) done[k] = done[k] && done[k] < d ? done[k] : d
    const tracked = [...new Set([...((p.tracked as string[]) ?? []), ...((o.tracked as string[]) ?? [])])]
    return { ...o, ...p, inv, tracked, done }
  },
  // a blueprint is kept for good in the game, so keep every one
  'citadelle.blueprints.v1': (p, o) => ({
    ...o,
    ...p,
    owned: [...new Set([...((p.owned as string[]) ?? []), ...((o.owned as string[]) ?? [])])],
    imported:
      [p.imported, o.imported]
        .filter((d): d is string => typeof d === 'string')
        .sort()
        .pop() ?? null,
  }),
  // manually tracked armor collection: keep every piece collected across devices
  'citadelle.armors.v1': (p, o) => ({
    ...o,
    ...p,
    owned: [...new Set([...((p.owned as string[]) ?? []), ...((o.owned as string[]) ?? [])])],
  }),
}

// for a key changed on both sides; `localNewer` says which one leads
export function mergeValue(key: string, local: string, remote: string, localNewer: boolean): string {
  const merge = MERGERS[key]
  const l = merge ? parse(local) : null
  const r = merge ? parse(remote) : null
  if (!merge || !l || !r) return localNewer ? local : remote
  return JSON.stringify(localNewer ? merge(l, r) : merge(r, l))
}
