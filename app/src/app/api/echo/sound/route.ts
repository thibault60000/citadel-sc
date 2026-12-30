import { untilNext } from '@/lib/citadle/game'
import { echoSound, readToken, soundTag } from '@/lib/echo/server'

// a game's sound by rank (i, from 0), asked with its listening key (t); the browser never learns the source file
// a day's sound is the same for everyone until midnight, so any cache may keep it till then
const fail = (status: number) => new Response(null, { status, headers: { 'cache-control': 'no-store' } })

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams
  const run = readToken(params.get('t'))
  const index = Number(params.get('i') ?? 0)
  if (!run || !Number.isInteger(index) || index < 0) return fail(404)
  const tag = soundTag(run, index)
  if (!tag) return fail(404)
  const headers = {
    'cache-control': run.f ? 'private, max-age=86400, immutable' : `public, max-age=${Math.max(60, Math.min(86_400, Math.floor(untilNext() / 1000)))}`,
    etag: tag,
    'x-content-type-options': 'nosniff',
    'x-robots-tag': 'noindex',
  }
  if (req.headers.get('if-none-match') === tag) return new Response(null, { status: 304, headers })
  try {
    const body = await echoSound(run, index)
    if (!body) return fail(503)
    return new Response(new Uint8Array(body), { headers: { ...headers, 'content-type': 'audio/mpeg', 'content-length': String(body.length) } })
  } catch {
    return fail(503)
  }
}
