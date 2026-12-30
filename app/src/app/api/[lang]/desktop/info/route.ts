import { type NextRequest } from 'next/server'
import { quickSheet } from '@/lib/desktop/info'
import { isLang, type Lang } from '@/i18n/config'
import { withLang } from '@/i18n/server-core'

// quick sheet of a search result for the desktop app (/api/<lang>/desktop/info?href=/ships/…)
// 404 when the page has no sheet, so the app opens the site
export async function GET(request: NextRequest, { params }: { params: Promise<{ lang: string }> }) {
  const l = (await params).lang
  const lang: Lang = isLang(l) ? l : 'fr'
  const href = (request.nextUrl.searchParams.get('href') ?? '').slice(0, 200)
  const sheet = href.startsWith('/') ? withLang(lang, () => quickSheet(href)) : null
  if (!sheet) return Response.json({ error: 'none' }, { status: 404 })
  return Response.json(sheet, { headers: { 'cache-control': 'private, max-age=600' } })
}
