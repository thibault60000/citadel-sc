import { priceChart } from '@/lib/prices/view'
import type { PriceChartKind } from '@/lib/prices/types'

// fetched when a chart opens, never shipped with the pages
// history only changes with a deploy, so each series is built once and cached by the CDN
export const revalidate = false
export const generateStaticParams = async () => []

const KINDS = new Set<PriceChartKind>(['commodity', 'terminal', 'item'])

export async function GET(_: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params
  // a malformed escape (%E0%A4%A) is a missing series, not a server error
  let key = id
  try {
    key = decodeURIComponent(id)
  } catch {
    // keep it as is; no series has such a name
  }
  const data = KINDS.has(kind as PriceChartKind) ? priceChart(kind as PriceChartKind, key) : null
  if (!data) return Response.json(null, { status: 404, headers: { 'cache-control': 'public, max-age=600, s-maxage=3600' } })
  return Response.json(data, { headers: { 'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' } })
}
