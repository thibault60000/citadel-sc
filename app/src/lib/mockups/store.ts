// ship 3D models and paint textures, served from our own disk once kept, so a sheet never depends on an outside link
import { createReadStream, openAsBlob } from 'node:fs'
import { mkdir, rename, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// a FleetYards file and its ship, used to ask for a fresh address
export type MockupSource =
  | { kind: 'holo'; url: string; slug: string; className: string }
  | { kind: 'model'; url: string; slug: string }
  | { kind: 'paint'; url: string; slug: string; paint: string; layer: 'base' | 'orm' | 'stencil' }

const API = 'https://api.fleetyards.net/v1/models'
// a separate folder in the same volume as the graded pictures
const DIR = process.env.MOCKUP_STORE_DIR || (process.env.IMAGE_STORE_DIR ? join(process.env.IMAGE_STORE_DIR, 'mockups') : null)
export const storingMockups = Boolean(DIR)
// a stored file older than this is fetched again in the background, in case FleetYards improved it
const REFRESH_DAYS = 30
// the heaviest textured models weigh around 40 MB
const MAX_BYTES = 150 * 1024 * 1024

const safe = (s: string) => s.toLowerCase().replace(/[^a-z0-9_-]+/g, '_')
// named after the ship, not the address, so a new address of the same file finds it again
export function mockupFile(src: MockupSource): string {
  if (src.kind === 'holo') return `holo-${safe(src.className)}.glb`
  if (src.kind === 'model') return `model-${safe(src.slug)}.glb`
  return `paint-${safe(src.slug)}-${safe(src.paint)}-${src.layer}`
}

const isGlb = (b: Uint8Array) => b.length > 12 && b[0] === 0x67 && b[1] === 0x6c && b[2] === 0x54 && b[3] === 0x46
const isPicture = (b: Uint8Array) =>
  (b[0] === 0x89 && b[1] === 0x50) ||
  (b[0] === 0xff && b[1] === 0xd8) ||
  (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45) ||
  (b[0] === 0xab && b[1] === 0x4b)
// a model where a model is expected, a picture for a paint (never FleetYards' 404 page)
const validMockup = (src: MockupSource, b: Uint8Array) => (src.kind === 'paint' ? isPicture(b) : isGlb(b))

function mockupType(b: Uint8Array): string {
  if (isGlb(b)) return 'model/gltf-binary'
  if (b[0] === 0x89) return 'image/png'
  if (b[0] === 0xff) return 'image/jpeg'
  if (b[0] === 0x52) return 'image/webp'
  if (b[0] === 0xab) return 'image/ktx2'
  return 'application/octet-stream'
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped third-party JSON, read field by field
type Raw = Record<string, any>
const link = (v: unknown): string | null => {
  const u = typeof v === 'string' ? v : (v as Raw | null)?.url
  return typeof u === 'string' && u ? u : null
}
const LAYER = {
  base: ['holoTextureLite', 'holoTexture'],
  orm: ['holoTextureOrmLite', 'holoTextureOrm'],
  stencil: ['holoTextureStencilLite', 'holoTextureStencil'],
}

// the address FleetYards gives the same file today (keep the fields in phase with the data repository)
async function freshMockupUrl(src: MockupSource, getJson: (url: string) => Promise<unknown>): Promise<string | null> {
  if (src.kind === 'paint') {
    const raw = (await getJson(`${API}/${encodeURIComponent(src.slug)}/paints`)) as Raw[] | { items?: Raw[] }
    const p = (Array.isArray(raw) ? raw : (raw.items ?? [])).find((x) => x?.slug === src.paint)
    const [lite, full] = LAYER[src.layer]
    return p ? (link(p.media?.[lite]) ?? link(p.media?.[full])) : null
  }
  const m = (await getJson(`${API}/${encodeURIComponent(src.slug)}`)) as Raw
  if (src.kind === 'holo') return link(m?.holo) ?? link(m?.media?.holo)
  return link(m?.media?.holoTexturedLite) ?? link(m?.media?.holoTextured)
}

async function download(url: string): Promise<Uint8Array | null> {
  const res = await fetch(url, { signal: AbortSignal.timeout(90_000) }).catch(() => null)
  // FleetYards redirects dead blobs to its "/404" page
  if (!res?.ok || /\/404\/?$/.test(new URL(res.url || url).pathname)) return null
  if (Number(res.headers.get('content-length')) > MAX_BYTES) return null
  const body = new Uint8Array(await res.arrayBuffer().catch(() => new ArrayBuffer(0)))
  return body.length && body.length <= MAX_BYTES ? body : null
}
const getJson = async (url: string) => {
  const res = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(30_000) })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json()
}

// from the snapshot's link, else today's
async function fetchMockup(src: MockupSource): Promise<Uint8Array | null> {
  const first = await download(src.url)
  if (first && validMockup(src, first)) return first
  const fresh = await freshMockupUrl(src, getJson).catch(() => null)
  if (!fresh || fresh === src.url) return null
  const again = await download(fresh)
  return again && validMockup(src, again) ? again : null
}

// one download at a time per file, however many visitors ask for it
const pending = new Map<string, Promise<boolean>>()
function fill(src: MockupSource): Promise<boolean> {
  const name = mockupFile(src)
  let p = pending.get(name)
  if (!p) {
    p = (async () => {
      const body = await fetchMockup(src)
      if (!body) return false
      // written beside then renamed, so a reader never gets half a file
      const to = join(DIR!, name)
      const tmp = `${to}.${process.pid}.tmp`
      await mkdir(DIR!, { recursive: true })
      await writeFile(tmp, body)
      await rename(tmp, to)
      return true
    })()
      .catch(() => false)
      .finally(() => pending.delete(name))
    pending.set(name, p)
  }
  return p
}

async function head(path: string): Promise<Uint8Array> {
  const chunks: Buffer[] = []
  for await (const c of createReadStream(path, { start: 0, end: 15 })) chunks.push(c as Buffer)
  return new Uint8Array(Buffer.concat(chunks))
}

// fetched first if missing; null when neither the disk nor FleetYards has it
export async function storedMockup(src: MockupSource): Promise<{ body: ReadableStream; size: number; type: string } | null> {
  if (!DIR) return null
  const path = join(DIR, mockupFile(src))
  let info = await stat(path).catch(() => null)
  if (!info) {
    if (!(await fill(src))) return null
    info = await stat(path).catch(() => null)
    if (!info) return null
  } else if (Date.now() - info.mtimeMs > REFRESH_DAYS * 86_400_000) {
    // served as is now, renewed for the next visitor (a failed renewal keeps the old file)
    void fill(src)
  }
  const type = mockupType(await head(path))
  // a blob stream stops cleanly when the visitor leaves mid-file (Readable.toWeb throws then)
  return { body: (await openAsBlob(path)).stream(), size: info.size, type }
}
