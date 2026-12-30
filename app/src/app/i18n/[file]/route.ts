import { LANGS, isLang } from '@/i18n/config'
import { catalogScript, catalogVersion } from '@/i18n/server-core'

// a language's browser catalog (src/i18n/client.tsx), kept a year by the browser and the CDN; a new version is a new name
export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return LANGS.filter((l) => l !== 'fr').map((l) => ({ file: `${l}.${catalogVersion(l)}.js` }))
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const lang = (await params).file.split('.')[0]
  if (!isLang(lang)) return new Response('', { status: 404 })
  return new Response(catalogScript(lang), {
    headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable' },
  })
}
