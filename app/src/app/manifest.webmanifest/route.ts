import type { MetadataRoute } from 'next'
import { DEFAULT_LANG, isLang, localePath, siteName, type Lang } from '@/i18n/config'
import { t } from '@/i18n/runtime'
import { withLang } from '@/i18n/server-core'

// in the language of the page it is installed from (?lang=, linked by the layout); same hexagon as the header
export async function GET(request: Request) {
  const asked = new URL(request.url).searchParams.get('lang')
  const lang: Lang = isLang(asked) ? asked : DEFAULT_LANG
  const body = withLang(lang, () => manifest(lang))
  return new Response(JSON.stringify(body), {
    headers: {
      'content-type': 'application/manifest+json; charset=utf-8',
      'cache-control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800',
    },
  })
}

function manifest(lang: Lang): MetadataRoute.Manifest {
  const go = (href: string) => localePath(lang, href)
  return {
    name: `${siteName(lang)} — SC`,
    short_name: siteName(lang),
    description: t('Le compagnon SC en français : événements, contrats, Wikelo, vaisseaux, minage et commerce.'),
    lang,
    start_url: go('/'),
    scope: '/',
    display: 'standalone',
    background_color: '#12110e',
    theme_color: '#12110e',
    categories: ['games', 'utilities'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: t('Événements'), url: go('/events') },
      { name: t('Contrats'), url: go('/contracts') },
      { name: 'Wikelo', url: go('/wikelo') },
      { name: t('Routes commerciales'), url: go('/routes') },
    ],
  }
}
