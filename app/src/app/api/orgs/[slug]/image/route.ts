import sharp from 'sharp'
import { db } from '@/lib/account/server'
import { can, membership, orgBySlug, viewer } from '@/lib/orgs/db'
import { json } from '../../respond'

// logo and banner, re-encoded as WebP of a fixed size so nothing but a picture is ever stored or served
const SIZES = { logo: { width: 320, height: 320 }, banner: { width: 1600, height: 400 } } as const
type Which = keyof typeof SIZES
const which = (u: URL): Which | null => {
  const k = u.searchParams.get('k')
  return k === 'logo' || k === 'banner' ? k : null
}

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const k = which(new URL(req.url))
  if (!k) return new Response(null, { status: 404 })
  try {
    const { rows } = await db().query<{ img: Buffer | null }>(`select ${k} as img from org where slug = $1`, [slug])
    const img = rows[0]?.img
    if (!img) return new Response(null, { status: 404 })
    // the address carries the version (?v=), so a new picture gets a new address
    return new Response(new Uint8Array(img), {
      headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' },
    })
  } catch {
    return new Response(null, { status: 503 })
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const k = which(new URL(req.url))
  if (!k) return json({ error: 'kind' }, 400)
  try {
    const me = await viewer(req.headers)
    if (!me) return json({ error: 'signin' }, 401)
    const org = await orgBySlug(slug)
    if (!org) return json({ error: 'org' }, 404)
    if (!can(await membership(org.id, me.id), 'edit')) return json({ error: 'perm' }, 403)
    if (new URL(req.url).searchParams.has('remove')) {
      await db().query(`update org set ${k} = null, ${k}_v = ${k}_v + 1 where id = $1`, [org.id])
      return json({ ok: true })
    }
    const buf = Buffer.from(await req.arrayBuffer())
    if (!buf.length || buf.length > 6_000_000) return json({ error: 'size' }, 413)
    const out = await sharp(buf, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ ...SIZES[k], fit: 'cover', position: 'attention' })
      .webp({ quality: 82 })
      .toBuffer()
      .catch(() => null)
    if (!out) return json({ error: 'image' }, 400)
    await db().query(`update org set ${k} = $2, ${k}_v = ${k}_v + 1 where id = $1`, [org.id, out])
    return json({ ok: true })
  } catch {
    return json({ error: 'unavailable' }, 503)
  }
}
