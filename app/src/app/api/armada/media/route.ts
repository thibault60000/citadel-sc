import { concept, ship, shipMedia } from '@/lib/data'
import type { ShipMedia } from '@/lib/armada/entries'

// the page asks for its own ships only; the whole catalogue would weigh several hundred kilobytes
const MAX = 200

export async function GET(req: Request) {
  const slugs = (new URL(req.url).searchParams.get('ships') ?? '')
    .split(',')
    .filter((s) => /^[\w-]{1,80}$/.test(s))
    .slice(0, MAX)
  const out: Record<string, ShipMedia> = {}
  for (const slug of new Set(slugs)) {
    const s = ship(slug) ?? concept(slug)
    const m = s && shipMedia(s)
    if (m) out[slug] = m
  }
  return Response.json(out, { headers: { 'cache-control': 'public, max-age=600, s-maxage=3600' } })
}
