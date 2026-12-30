import { type NextRequest } from 'next/server'
import { searchIndex } from '@/lib/search'
import { CATS, KIND, mergeTwins, prepare, search, type CatId, type Hit, type Prepared } from '@/lib/search/match'
import { isLang, type Lang } from '@/i18n/config'
import { withLang } from '@/i18n/server-core'

// searching here keeps the full catalogue out of the browser
// one index per language
const prepared = new Map<Lang, Prepared[]>()

const MAX = 600

export async function GET(request: NextRequest, { params }: { params: Promise<{ lang: string }> }) {
  const l = (await params).lang
  const lang: Lang = isLang(l) ? l : 'fr'
  const q = (request.nextUrl.searchParams.get('q') ?? '').slice(0, 80).trim()
  const cat = request.nextUrl.searchParams.get('t') as CatId | null
  // the palette warms this language's index on open (a second on a fresh server), so the first word finds it ready
  if (request.nextUrl.searchParams.has('warm')) {
    if (!prepared.has(lang))
      prepared.set(
        lang,
        withLang(lang, () => searchIndex().map(prepare)),
      )
    return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } })
  }
  if (!q) return Response.json({ total: 0, counts: [], hits: [] })
  if (!prepared.has(lang))
    prepared.set(
      lang,
      withLang(lang, () => searchIndex().map(prepare)),
    )
  const all = search(prepared.get(lang)!, q, MAX)
  const counts = new Map<CatId, number>()
  for (const h of all) counts.set(KIND[h.e[0]].cat, (counts.get(KIND[h.e[0]].cat) ?? 0) + 1)
  // 40 best of one category, or the 4 best of each
  let hits: Hit[]
  if (cat && CATS.some((c) => c.id === cat)) hits = all.filter((h) => KIND[h.e[0]].cat === cat).slice(0, 40)
  else {
    const per = new Map<CatId, number>()
    hits = mergeTwins(all).filter((h) => {
      const c = KIND[h.e[0]].cat
      per.set(c, (per.get(c) ?? 0) + 1)
      return per.get(c)! <= 4
    })
  }
  return Response.json(
    { total: mergeTwins(all).length, counts: [...counts], hits },
    { headers: { 'cache-control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400' } },
  )
}
