import { holoSource } from '@/lib/data'
import { storedMockup, storingMockups } from '@/lib/mockups/store'

// room for a first download of a heavy model from FleetYards
export const maxDuration = 120

// ship 3D models and paint textures (src/components/ship-holo/), known to the page by an opaque key only
// served from the disk store (lib/mockups/store.ts), else the browser is sent to the file itself
export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params
  const src = /^[0-9a-f]{16}$/.test(key) ? holoSource(key) : null
  if (!src) return new Response('introuvable', { status: 404 })
  if (!storingMockups) {
    return new Response(null, { status: 302, headers: { location: src.url, 'cache-control': 'public, max-age=3600, s-maxage=86400' } })
  }
  const file = await storedMockup(src)
  // missing on disk and at FleetYards today, so ask again soon
  if (!file) return new Response('indisponible', { status: 502, headers: { 'cache-control': 'public, max-age=60' } })
  return new Response(file.body, {
    headers: {
      'content-type': file.type,
      'content-length': String(file.size),
      'cache-control': 'public, max-age=86400',
      'x-content-type-options': 'nosniff',
    },
  })
}
