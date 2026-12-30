import { shipParts } from '@/components/ship-sheet'
import { ship } from '@/lib/data'
import { withLang } from '@/i18n/server-core'

// the parts of a ship's sheet (hold, stealth…) for the dashboard builder
export const revalidate = false
export const generateStaticParams = async () => []

export async function GET(_: Request, { params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params
  const s = ship(slug)
  if (!s) return Response.json([], { status: 404 })
  return Response.json(
    withLang(lang, () => shipParts(s).map((p) => p.id)),
    { headers: { 'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' } },
  )
}
