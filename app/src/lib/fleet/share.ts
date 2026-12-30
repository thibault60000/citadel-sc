// the whole fleet is packed in the address (`/fleet/share?d=…`); nothing is stored on a server
import { cleanFleet, type Fleet, type FleetShip } from './model'

export const SHARE_PATH = '/fleet/share'
// keeps a link well under what browsers and chats carry (~8 000 characters)
export const SHARE_MAX = 150

export interface SharedFleet {
  owner: string
  ships: Omit<FleetShip, 'id' | 'added'>[]
}

// [slug, nickname, origin, build query, build label, paint], trailing empties dropped
type Row = [string, string?, string?, string?, string?, string?]

const toB64 = (text: string) => {
  let bin = ''
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromB64 = (b64: string) => {
  const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

const cleanOwner = (s: unknown) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, 32) : '')

export function encodeShare(fleet: Fleet, owner = ''): string {
  const rows = fleet.ships.slice(0, SHARE_MAX).map((s) => {
    const row: Row = [s.slug, s.nickname, s.origin ?? '', s.build?.q ?? '', s.build?.label ?? '', s.paint ?? '']
    while (row.length > 1 && !row[row.length - 1]) row.pop()
    return row
  })
  const name = cleanOwner(owner)
  return toB64(JSON.stringify(name ? { v: 1, n: name, s: rows } : { v: 1, s: rows }))
}

// a truncated or hand-made link yields null rather than a broken page
export function decodeShare(d: string | null | undefined): SharedFleet | null {
  if (!d || d.length > 12_000 || !/^[\w-]+$/.test(d)) return null
  try {
    const raw = JSON.parse(fromB64(d)) as { v?: number; n?: unknown; s?: unknown }
    if (raw?.v !== 1 || !Array.isArray(raw.s)) return null
    const rows = raw.s.filter((r): r is Row => Array.isArray(r) && typeof r[0] === 'string').slice(0, SHARE_MAX)
    const fleet = cleanFleet({
      ships: rows.map(([slug, nickname, origin, q, label, paint]) => ({
        id: 'x',
        slug,
        nickname,
        origin: origin || null,
        build: typeof q === 'string' && /^[\w=&.-]{1,400}$/.test(q) ? { q, label: (label || 'Personnalisée').slice(0, 30), changes: 0 } : null,
        paint,
        added: '',
      })),
    })
    if (!fleet.ships.length) return null
    return {
      owner: cleanOwner(raw.n),
      ships: fleet.ships.map(({ slug, nickname, origin, build, paint }) => ({ slug, nickname, origin, build, ...(paint ? { paint } : {}) })),
    }
  } catch {
    return null
  }
}
