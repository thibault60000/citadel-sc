import { ship } from '@/lib/data'
import { upgradesFor } from '@/lib/ships/upgrades'
import { withLang } from '@/i18n/server-core'

// fetched when the upgrade window opens rather than shipped with the page (over half its weight)
// built once a day per ship, cached by the CDN
export const revalidate = false
export const generateStaticParams = async () => []

export async function GET(_: Request, { params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params
  const s = ship(slug)
  if (!s) return Response.json([], { status: 404 })
  const slots = withLang(lang, () => upgradesFor(s)).filter((x, i, a) => x.options.length && a.findIndex((y) => y.id === x.id) === i)
  return Response.json(slots, { headers: { 'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' } })
}
