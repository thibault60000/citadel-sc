import { ship } from '@/lib/data'
import { buildData } from '@/lib/ships/builder'
import { withLang } from '@/i18n/server-core'

// fetched on the first swap rather than shipped with the page; built once a day per ship, cached by the CDN
export const revalidate = false
export const generateStaticParams = async () => []

export async function GET(_: Request, { params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params
  const s = ship(slug)
  if (!s) return Response.json(null, { status: 404 })
  return Response.json(
    withLang(lang, () => buildData(s)),
    { headers: { 'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' } },
  )
}
