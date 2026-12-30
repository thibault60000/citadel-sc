import type { Metadata, Viewport } from 'next'
import './globals.css'
import '@/styles/shell.css'
import '@/styles/wide.css'
import '@/styles/wide-pages.css'
import '@/styles/section-scroll.css'
import { Suspense } from 'react'
import { Analytics } from '@/components/analytics'
import { IconSprite } from '@/components/icon-sprite'
import { SiteGuard } from '@/components/site-guard'
import { siteRules } from '@/lib/site-rules'
import { LAYOUT_BOOT } from '@/lib/layout'
import { WIDE_BOOT } from '@/lib/wide'
import { FOLD_BOOT } from '@/lib/fold'
import { SECTION_BOOT } from '@/lib/section-scroll'
import { LATEST } from '@/lib/changelog'
import { wnBoot } from '@/lib/release-seen'
import { THEME_BOOT } from '@/lib/theme'
import { SITE_URL, languageAlternates, shareImage } from '@/lib/seo'
import { notFound } from 'next/navigation'
import { lang as rootLang } from 'next/root-params'
import { I18nProvider } from '@/i18n/client'
import { LANGS, LANG_INFO, isLang, siteName, type Lang } from '@/i18n/config'
import { t } from '@/i18n/runtime'
import { catalogVersion, initLang } from '@/i18n/server'

const DESCRIPTION_FR =
  'Star Citizen en français : vaisseaux, armures et armes, routes commerciales, minage, contrats, fabrication, Wikelo et événements, mis à jour chaque jour.'
const TITLE_FR = 'La Citadelle — Star Citizen en français : vaisseaux, commerce, minage et guides'

export async function generateMetadata(): Promise<Metadata> {
  const lang = await initLang()
  const DESCRIPTION = t(DESCRIPTION_FR)
  const TITLE = t(TITLE_FR)
  const SITE_NAME = siteName(lang)
  const IMAGE = shareImage('site', lang, SITE_NAME)
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: TITLE, template: `%s | ${SITE_NAME}` },
    description: DESCRIPTION,
    applicationName: SITE_NAME,
    // manifest in the page's language (src/app/manifest.webmanifest/route.ts)
    manifest: lang === 'fr' ? '/manifest.webmanifest' : `/manifest.webmanifest?lang=${lang}`,
    keywords: [
      'Star Citizen',
      'Star Citizen français',
      'Star Citizen FR',
      'guide Star Citizen',
      'vaisseaux Star Citizen',
      'routes commerciales Star Citizen',
      'minage Star Citizen',
      'contrats Star Citizen',
      'fabrication Star Citizen',
      'Wikelo',
      'Pyro',
      'Stanton',
      'Nyx',
    ],
    category: 'games',
    alternates: { canonical: lang === 'fr' ? '/' : `/${lang}`, languages: languageAlternates('/') },
    openGraph: {
      title: TITLE,
      description: DESCRIPTION,
      url: lang === 'fr' ? '/' : `/${lang}`,
      siteName: SITE_NAME,
      locale: LANG_INFO[lang].og,
      alternateLocale: LANGS.filter((l) => l !== lang).map((l) => LANG_INFO[l].og),
      type: 'website',
      images: [IMAGE],
    },
    twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: [IMAGE] },
    // big previews and full snippets
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
    appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: 'black-translucent' },
    formatDetection: { telephone: false },
    // search console ownership; tokens come from repository variables at build time
    verification: {
      ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
      ...(process.env.BING_SITE_VERIFICATION ? { other: { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } } : {}),
    },
    // reuse terms, also sent as headers by next.config.ts (site/garde.json of the data)
    ...(siteRules().meta ? { other: siteRules().meta } : {}),
  }
}

export const viewport: Viewport = {
  themeColor: '#12110e',
  colorScheme: 'dark',
}

// publisher info and the search box under the site in Google's results
const jsonLd = (lang: Lang) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#org`,
      name: siteName(lang),
      alternateName: siteName(lang === 'fr' ? 'en' : 'fr'),
      url: SITE_URL,
      logo: `${SITE_URL}/icons/icon-512.png`,
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#site`,
      name: siteName(lang),
      alternateName: [siteName(lang === 'fr' ? 'en' : 'fr'), `${siteName(lang)} SC`, `${siteName(lang)} Star Citizen`],
      url: lang === 'fr' ? SITE_URL : `${SITE_URL}/${lang}`,
      inLanguage: LANG_INFO[lang].intl,
      description: t(DESCRIPTION_FR),
      publisher: { '@id': `${SITE_URL}/#org` },
      about: { '@type': 'VideoGame', name: 'Star Citizen', gamePlatform: 'PC' },
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}${lang === 'fr' ? '' : `/${lang}`}/search?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
  ],
})

// prerender every language where a page has no data of its own to wait for
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }))
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // the proxy sends addresses with no language here; they do not exist
  if (!isLang(await rootLang())) notFound()
  const lang = await initLang()
  return (
    // data-mode and data-wn-read are set before the first paint, out of React's sight
    <html lang={lang} suppressHydrationWarning>
      <head>
        {/* preload the body and heading fonts, which would otherwise wait for the stylesheets */}
        <link rel="preload" href="/fonts/barlow-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/big-shoulders-display-800.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/barlow-700.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/jetbrains-mono-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        {/* the site's words in this language, before the page's code runs (src/i18n/client.tsx); French has none */}
        {lang === 'fr' ? null : <script src={`/i18n/${lang}.${catalogVersion(lang)}.js`} />}
        <script dangerouslySetInnerHTML={{ __html: wnBoot(LATEST.id) }} />
        {/* light theme if chosen, set before the first paint (src/lib/theme.ts) */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
        {/* standard width if chosen over the extended display (src/lib/wide.ts) */}
        <script dangerouslySetInnerHTML={{ __html: WIDE_BOOT }} />
        {/* blocks moved or hidden by the visitor, as CSS before the first paint (src/lib/layout.ts) */}
        <script dangerouslySetInnerHTML={{ __html: LAYOUT_BOOT }} />
        {/* sections folded in this browser, as CSS before the first paint (src/lib/fold.ts) */}
        <script dangerouslySetInnerHTML={{ __html: FOLD_BOOT }} />
        {/* links to a section open at the top and glide down to it (src/lib/section-scroll.ts) */}
        <script dangerouslySetInnerHTML={{ __html: SECTION_BOOT }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(lang)) }} />
      </head>
      <body>
        <I18nProvider lang={lang} version={lang === 'fr' ? '' : catalogVersion(lang)}>
          <IconSprite />
          <SiteGuard notes={siteRules().console ?? []} />
          {children}
          {/* cookieless analytics (src/lib/analytics) reads the query string, hence its own boundary */}
          <Suspense>
            <Analytics />
          </Suspense>
        </I18nProvider>
      </body>
    </html>
  )
}
