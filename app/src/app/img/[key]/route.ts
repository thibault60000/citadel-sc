// pictures fetched from their source once, graded to the house look and cached by the CDN
import { snapshotTexts } from '@/lib/data'
import { GUIDES } from '@/lib/guides/content'
import { HANGAR_SHIPS, ZONES } from '@/lib/contested/zones'
import { IMAGE_WIDTHS } from '@/lib/images/key'
import { imageSource } from '@/lib/images/registry'
import { PAGE_IMAGES } from '@/lib/images/pages'
import { EXPOS } from '@/lib/events/expo'
import { gradedPicture } from '@/lib/images/source'

// room for the retries of a slow source (lib/images/source.ts)
export const maxDuration = 60

// the constants register their pictures when loaded
void [GUIDES, ZONES, HANGAR_SHIPS, PAGE_IMAGES, EXPOS]

const YEAR = 'public, max-age=31536000, s-maxage=31536000, immutable'
// retry a failed source soon, so a hole on a page does not stay ten minutes
const RETRY_SOON = 'public, s-maxage=60'

export async function GET(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params
  if (!/^[rp][0-9a-f]{16}$/.test(key)) return new Response('not found', { status: 404 })
  const url = imageSource(key, snapshotTexts)
  if (!url) return new Response('not found', { status: 404 })
  const u = new URL(req.url)
  const asked = Number(u.searchParams.get('w')) || 1600
  const width = IMAGE_WIDTHS.find((w) => w >= asked) ?? 1600
  // one copy per standard width; other widths or parameters redirect to it, so nobody can make the server
  // grade the same picture again and again or fill the CDN with copies
  const canonical = u.searchParams.has('w') ? `?w=${width}` : ''
  if (u.search !== canonical) {
    return new Response(null, { status: 308, headers: { location: `/img/${key}${canonical}`, 'cache-control': YEAR } })
  }
  const headers = {
    'content-type': 'image/webp',
    'cache-control': YEAR,
    'content-disposition': `inline; filename="citadelle-${key}.webp"`,
    'x-content-type-options': 'nosniff',
  }
  try {
    // this width if cut before (the disk store of a server with no CDN in front), else made from its source
    const made = await gradedPicture(key, url, width)
    if (!made) return new Response('unavailable', { status: 502, headers: { 'cache-control': RETRY_SOON } })
    return new Response(made as BodyInit, { headers })
  } catch {
    return new Response('unavailable', { status: 502, headers: { 'cache-control': RETRY_SOON } })
  }
}
