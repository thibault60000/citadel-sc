// a fetch on behalf of the data repository's tools: only the hosts of src/lib/relay.ts, only with the secret token
// (env RELAY_TOKEN)
import { type NextRequest } from 'next/server'
import { sameSecret } from '@/lib/guard'
import { relayAgent, relayHosts } from '@/lib/relay'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const deny = (status: number, text: string) => new Response(text, { status, headers: { 'cache-control': 'no-store' } })

export async function GET(request: NextRequest) {
  const token = process.env.RELAY_TOKEN
  // without the token the address does not exist
  if (!sameSecret(request.headers.get('x-relay-token'), token)) return deny(404, 'introuvable')
  let target: URL
  try {
    target = new URL(request.nextUrl.searchParams.get('url') ?? '')
  } catch {
    return deny(400, 'url invalide')
  }
  if (target.protocol !== 'https:' || !relayHosts().has(target.hostname)) return deny(400, 'hôte non autorisé')
  const upstream = await fetch(target, {
    headers: { 'user-agent': relayAgent(), accept: 'application/json, text/plain, */*' },
    signal: AbortSignal.timeout(55_000),
    cache: 'no-store',
  }).catch(() => null)
  if (!upstream) return deny(504, 'hôte injoignable')
  // streamed and gzipped on the way: some files weigh over 10 MB inflated, more than a function answer may carry
  const gzip = Boolean(upstream.body) && /\bgzip\b/.test(request.headers.get('accept-encoding') ?? '')
  const headers: Record<string, string> = {
    'content-type': upstream.headers.get('content-type') ?? 'application/octet-stream',
    'cache-control': 'no-store',
  }
  if (gzip) headers['content-encoding'] = 'gzip'
  return new Response(gzip ? upstream.body!.pipeThrough(new CompressionStream('gzip')) : upstream.body, { status: upstream.status, headers })
}
