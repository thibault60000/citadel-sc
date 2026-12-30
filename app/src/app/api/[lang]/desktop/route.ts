import { desktopBundle } from '@/lib/desktop/bundle'
import { LANGS } from '@/i18n/config'
import { withLang } from '@/i18n/server-core'

// desktop app data (/api/<lang>/desktop), built at deploy time, for signed app calls only (src/lib/guard.ts appCall):
// no shared cache may keep a copy
export const dynamic = 'force-static'
export const revalidate = false
export const dynamicParams = false

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }))
}

export async function GET(_: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  return Response.json(
    withLang(lang, () => desktopBundle()),
    { headers: { 'cache-control': 'private, no-store' } },
  )
}
