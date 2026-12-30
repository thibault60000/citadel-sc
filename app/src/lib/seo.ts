import type { Metadata } from 'next'
import { LANGS, LANG_INFO, localePath, siteName, type Lang } from '@/i18n/config'
import { currentLang } from '@/i18n/runtime'

// the French name; siteName(lang) for the name in a language ("Citadel" outside French)
export const SITE_NAME = siteName('fr')
// canonical host, override it with NEXT_PUBLIC_SITE_URL once a custom domain is set
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.citadelsc.com').replace(/\/$/, '')

// share pictures (public/og/<name>-<lang>.png, scripts/og-images.ts and games-og.ts). Apps (Discord, WhatsApp,
// Facebook, X…) cache a picture for weeks under the same url, so bump OG_VERSION whenever one is redrawn
const OG_VERSION = 2
type ShareName = 'site' | 'citadle' | 'echo' | 'fragment'
export const shareImage = (name: ShareName, lang: Lang, alt: string) => ({
  url: `/og/${name}-${lang}.png?v=${OG_VERSION}`,
  width: 1200,
  height: 630,
  type: 'image/png',
  alt,
})

// search engines cut descriptions around 155 characters, so stop on a word
export function clip(text: string, max = 155): string {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  return `${t.slice(0, t.lastIndexOf(' ', max - 1)).replace(/[\s,;:.–—-]+$/, '')}…`
}

// the same page in every language, for the search engines (hreflang); French is also the default
export function languageAlternates(path: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const lang of LANGS) out[LANG_INFO[lang].intl] = localePath(lang, path)
  out['x-default'] = localePath('fr', path)
  return out
}

// title, description, canonical url and social cards in the request's language. Call it from generateMetadata
// after initLang(), with texts already translated; `share` gives a game its own picture
export function pageMeta(o: { title: string; description: string; path: string; image?: string | null; share?: ShareName }): Metadata {
  const lang = currentLang()
  const description = clip(o.description)
  const images = [o.image ? { url: o.image, alt: o.title } : shareImage(o.share ?? 'site', lang, o.share ? o.title : siteName(lang))]
  const url = localePath(lang, o.path)
  return {
    title: o.title,
    description,
    alternates: { canonical: url, languages: languageAlternates(o.path) },
    openGraph: {
      title: o.title,
      description,
      url,
      siteName: siteName(lang),
      locale: LANG_INFO[lang].og,
      alternateLocale: LANGS.filter((l) => l !== lang).map((l) => LANG_INFO[l].og),
      type: 'website',
      images,
    },
    twitter: { card: 'summary_large_image', title: o.title, description, images },
  }
}
