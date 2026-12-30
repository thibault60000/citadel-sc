// packs a scene and its ships (name, paint) into the link (`/fleet/chart?d=…`); nothing is stored on a server
// `fleet` holds every ship of the scene, the player's own and those added to it alike
import { cleanFleet, type FleetShip } from '../fleet/model'
import { cleanScene, defaultScene, type Scene, type SceneShip } from './model'

export const ARMADA_PATH = '/fleet/chart'
const SHARE_MAX = 150

// the scene carries its own ships (`extra`), whoever's fleet they came from
export interface SharedScene {
  owner: string
  scene: Scene
}

// [slug, nickname, paint], trailing empties dropped
type Row = [string, string?, string?]
interface Packed {
  v: 1
  n?: string
  s: Row[]
  // only what differs from a default scene; ships by their index in `s`
  c: Record<string, unknown>
}

const toB64 = (bytes: Uint8Array) => {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromB64 = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

// a scene is a few kilobytes, so stop unpacking beyond this
const MAX_BYTES = 400_000

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(stream).getReader()
  const parts: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > MAX_BYTES) {
      void reader.cancel()
      throw new Error('too large')
    }
    parts.push(value)
  }
  const out = new Uint8Array(size)
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

const cleanOwner = (s: unknown) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, 32) : '')

export async function encodeScene(fleet: FleetShip[], scene: Scene, owner = ''): Promise<string> {
  const shown = fleet.filter((f) => !scene.ships[f.id]?.hidden).slice(0, SHARE_MAX)
  const rows = shown.map((f) => {
    const row: Row = [f.slug, f.nickname, f.paint ?? '']
    while (row.length > 1 && !row[row.length - 1]) row.pop()
    return row
  })
  const base = defaultScene() as unknown as Record<string, unknown>
  const c: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(scene)) {
    if (k === 'id' || k === 'name' || k === 'ships' || k === 'extra' || k === 'fleet') continue
    if (JSON.stringify(v) !== JSON.stringify(base[k])) c[k] = v
  }
  const ships: Record<string, SceneShip> = {}
  shown.forEach((f, i) => {
    const o = scene.ships[f.id]
    if (o && Object.keys(o).length) ships[`i${i}`] = o
  })
  if (Object.keys(ships).length) c.ships = ships
  const packed: Packed = { v: 1, s: rows, c }
  const name = cleanOwner(owner)
  if (name) packed.n = name
  return toB64(await pipe(new TextEncoder().encode(JSON.stringify(packed)), new CompressionStream('deflate-raw')))
}

// a truncated or hand-made link yields null rather than a broken page
export async function decodeScene(d: string | null | undefined): Promise<SharedScene | null> {
  if (!d || d.length > 16_000 || !/^[\w-]+$/.test(d)) return null
  try {
    const raw = JSON.parse(new TextDecoder().decode(await pipe(fromB64(d), new DecompressionStream('deflate-raw')))) as Partial<Packed>
    if (raw?.v !== 1 || !Array.isArray(raw.s)) return null
    const rows = raw.s.filter((r): r is Row => Array.isArray(r) && typeof r[0] === 'string').slice(0, SHARE_MAX)
    const fleet = cleanFleet({ ships: rows.map(([slug, nickname, paint], i) => ({ id: `i${i}`, slug, nickname, paint, added: '' })) })
    if (!fleet.ships.length) return null
    const extra = fleet.ships.map((f) => ({ id: f.id, slug: f.slug, nickname: f.nickname, ...(f.paint ? { paint: f.paint } : {}) }))
    return { owner: cleanOwner(raw.n), scene: cleanScene({ ...(raw.c ?? {}), id: 'shared', fleet: false, extra }) }
  } catch {
    return null
  }
}
