import { dashEntities } from '@/lib/dashboard/entities'
import { LANGS } from '@/i18n/config'
import { withLang } from '@/i18n/server-core'

// what the dashboard builder can search (ores, commodities, zones, contracts, ships, gear models)
export const revalidate = 3600

export const generateStaticParams = () => LANGS.map((lang) => ({ lang }))

export async function GET(_: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  return Response.json(withLang(lang, dashEntities), { headers: { 'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' } })
}
