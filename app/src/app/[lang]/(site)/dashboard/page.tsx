import { DataBackup } from '@/components/data-backup'
import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { DashBoard } from '@/components/dashboard/board'
import { drawBlock } from '@/components/dashboard/blocks'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { DASH_COOKIE, decodeDash, HOME_BOARD, HOME_COOKIE } from '@/lib/dashboard/model'
import { WidePage } from '@/components/wide-switch'

export async function generateMetadata(): Promise<Metadata> {
  await initLang()
  return {
    title: t('Mon tableau de bord'),
    description: t('Ton tableau de bord Star Citizen : les blocs de La Citadelle qui te servent, disposés comme tu veux.'),
    robots: { index: false, follow: false },
  }
}

// the board lives in a cookie; blocks are drawn here with the site's components, then arranged in the browser
export default async function DashPage() {
  await initLang()
  const jar = await cookies()
  const blocks = decodeDash(jar.get(DASH_COOKIE)?.value)
  const now = new Date()
  const drawn = blocks.map((b) => {
    const d = drawBlock(b, now)
    return { b, title: d?.title ?? '', href: d?.href ?? null, node: d?.node ?? null, gone: !d }
  })
  return (
    <>
      <WidePage />
      <DashBoard blocks={drawn} home={jar.get(HOME_COOKIE)?.value === HOME_BOARD} />
      <DataBackup groups={['dashboard']} what={t('ton tableau de bord et la disposition de tes pages')} />
    </>
  )
}
