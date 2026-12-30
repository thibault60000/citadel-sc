import { readFile } from 'node:fs/promises'
import { dataPath } from '@/lib/data-dir'

// the pictures and zones of the Nyx I globe, kept with the data (src/components/nyx-globe)
const TYPES: Record<string, string> = {
  'surface.webp': 'image/webp',
  'surface-m.webp': 'image/webp',
  'surface-l.webp': 'image/webp',
  'climate.webp': 'image/webp',
  'zones.bin': 'application/octet-stream',
  'climate.bin': 'application/octet-stream',
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const type = Object.hasOwn(TYPES, file) ? TYPES[file] : null
  const body = type ? await readFile(/* turbopackIgnore: true */ dataPath('nyx1', file)).catch(() => null) : null
  if (!type || !body) return new Response('', { status: 404 })
  return new Response(new Uint8Array(body), { headers: { 'content-type': type, 'cache-control': 'public, max-age=86400' } })
}
