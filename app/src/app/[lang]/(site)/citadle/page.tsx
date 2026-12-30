import type { Metadata } from 'next'
import { Citadle } from '@/components/citadle/citadle'
import { citadleShips } from '@/lib/citadle/server'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { pageMeta } from '@/lib/seo'

// today's answer stays on the server (api/citadle); the ships' clues are public anyway
// own share picture (scripts/games-og.ts) and tab icon, so a link previews the game, not the site
export async function generateMetadata(): Promise<Metadata> {
  await initLang()
  const title = t('Citadle : devine le vaisseau SC du jour')
  const base = pageMeta({
    title,
    description: t(
      'Chaque jour, un vaisseau ou un véhicule SC à deviner : constructeur, rôle, taille, équipage, soute… chaque essai te rapproche. Classement du jour et grille à partager.',
    ),
    path: '/citadle',
    share: 'citadle',
  })
  return {
    ...base,
    title: { absolute: title },
    icons: { icon: [{ url: '/citadle/icon.svg', type: 'image/svg+xml' }] },
    openGraph: { ...base.openGraph, title, siteName: 'Citadle' },
    twitter: { ...base.twitter, title },
  }
}

export default async function CitadleRoute() {
  await initLang()
  return <Citadle ships={citadleShips()} />
}
