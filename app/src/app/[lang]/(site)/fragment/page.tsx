import type { Metadata } from 'next'
import { FragmentApp } from '@/components/fragment/fragment'
import { fragmentItems } from '@/lib/fragment/server'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageMeta } from '@/lib/seo'

// the answer and its picture stay on the server (api/fragment), which cuts the close-ups
export async function generateMetadata(): Promise<Metadata> {
  await initLang()
  const title = t('Fragment : reconnais le vaisseau SC sur un gros plan')
  const base = pageMeta({
    title,
    description: t(
      'Chaque jour, un gros plan d’un vaisseau ou d’un véhicule SC à reconnaître, et un lieu du verse à retrouver : chaque essai raté dézoome. Un classement du jour pour chacun, et un mode armes et armures FPS.',
    ),
    path: '/fragment',
    share: 'fragment',
  })
  return {
    ...base,
    title: { absolute: title },
    icons: { icon: [{ url: '/fragment/icon.svg', type: 'image/svg+xml' }] },
    openGraph: { ...base.openGraph, title, siteName: 'Fragment' },
    twitter: { ...base.twitter, title },
  }
}

export default async function FragmentRoute() {
  await initLang()
  return <FragmentApp items={fragmentItems()} />
}
