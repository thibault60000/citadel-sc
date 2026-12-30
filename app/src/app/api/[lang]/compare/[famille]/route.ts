import { compareFamilies, familyOptions } from '@/lib/compare/build'
import { LANGS } from '@/i18n/config'
import { withLang } from '@/i18n/server-core'

// one family's items for the comparator's picker (/api/<lang>/compare/<family>), built at deploy time
export const dynamic = 'force-static'
export const revalidate = false
export const dynamicParams = false

export function generateStaticParams() {
  return LANGS.flatMap((lang) => withLang(lang, () => compareFamilies().map((f) => ({ lang, famille: f.id }))))
}

export async function GET(_: Request, { params }: { params: Promise<{ lang: string; famille: string }> }) {
  const { lang, famille } = await params
  const list = withLang(lang, () => familyOptions(famille))
  if (!list) return Response.json([], { status: 404 })
  return Response.json(list, {
    headers: { 'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' },
  })
}
