import type { Metadata } from 'next'
import { EchoApp } from '@/components/echo/echo'
import { echoItems } from '@/lib/echo/server'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageMeta } from '@/lib/seo'

// the answer and its clip stay on the server (api/echo), which cuts the sound
export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  await initLang()
  const title = t('Écho : reconnais le vaisseau SC à son bruit')
  const base = pageMeta({
    title,
    description: t(
      'Chaque jour, un vaisseau SC à reconnaître au son de ses moteurs : jusqu’à quatre sons à écouter et deux indices à révéler si besoin. Un classement du jour et des parties libres.',
    ),
    path: '/echo',
    share: 'echo',
  })
  return {
    ...base,
    title: { absolute: title },
    icons: { icon: [{ url: '/echo/icon.svg', type: 'image/svg+xml' }] },
    openGraph: { ...base.openGraph, title, siteName: 'Écho' },
    twitter: { ...base.twitter, title },
  }
}

export default async function EchoRoute() {
  await initLang()
  // no clip name ever leaves the server
  return (
    <EchoApp
      items={echoItems().map(({ slug, href, name, maker, cat, size, image, alias }) => ({
        slug,
        href,
        name,
        maker,
        cat,
        size,
        image,
        ...(alias ? { alias } : {}),
      }))}
    />
  )
}
