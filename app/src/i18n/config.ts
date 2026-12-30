// French is the base with no prefix (/ships), the others have one (/en/ships)
// language order: address, then cookie, then browser. Shared by proxy, server and browser, so no imports here
export const LANGS = ['fr', 'en', 'de', 'es', 'it'] as const
export type Lang = (typeof LANGS)[number]
export const DEFAULT_LANG: Lang = 'fr'
// kept a year, read by src/proxy.ts
export const LANG_COOKIE = 'lc-lang'

const SITE_NAMES: Record<Lang, string> = { fr: 'Citadel', en: 'Citadel', de: 'Citadel', es: 'Citadel', it: 'Citadel' }
export const siteName = (lang: Lang): string => SITE_NAMES[lang]

export const LANG_INFO: Record<Lang, { native: string; short: string; intl: string; og: string; flag: string }> = {
  fr: { native: 'Français', short: 'FR', intl: 'fr-FR', og: 'fr_FR', flag: '🇫🇷' },
  en: { native: 'English', short: 'EN', intl: 'en-GB', og: 'en_GB', flag: '🇬🇧' },
  de: { native: 'Deutsch', short: 'DE', intl: 'de-DE', og: 'de_DE', flag: '🇩🇪' },
  es: { native: 'Español', short: 'ES', intl: 'es-ES', og: 'es_ES', flag: '🇪🇸' },
  it: { native: 'Italiano', short: 'IT', intl: 'it-IT', og: 'it_IT', flag: '🇮🇹' },
}

export const isLang = (x: unknown): x is Lang => typeof x === 'string' && (LANGS as readonly string[]).includes(x)

// never localized: APIs, images, files, the analytics relay
const RAW = /^\/(api|img|ingest|_next|fonts|draco|icons|models)(\/|$)|\.[a-z0-9]{2,5}$/i

// "/ships" -> "/en/ships", French unchanged; only the site's own pages
export function localePath(lang: Lang, href: string): string {
  if (!href.startsWith('/') || href.startsWith('//') || RAW.test(href.split(/[?#]/)[0])) return href
  const bare = stripLang(href)
  if (lang === DEFAULT_LANG) return bare
  return bare === '/' ? `/${lang}` : bare.startsWith('/?') || bare.startsWith('/#') ? `/${lang}${bare.slice(1)}` : `/${lang}${bare}`
}

// "/en/ships?x" -> "/ships?x"
export function stripLang(href: string): string {
  const m = href.match(/^\/(fr|en|de|es|it)(?=[/?#]|$)/)
  if (!m) return href
  const rest = href.slice(m[0].length)
  return rest.startsWith('/') ? rest : `/${rest}`
}

export function langOfPath(path: string): Lang {
  const m = path.match(/^\/(en|de|es|it)(?=[/?#]|$)/)
  return m ? (m[1] as Lang) : DEFAULT_LANG
}

// best match for an Accept-Language header ("de-CH,de;q=0.9,en;q=0.8"), null when none fits
export function pickLang(header: string | null | undefined): Lang | null {
  if (!header) return null
  const wanted = header
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';')
      const q = params.find((p) => p.trim().startsWith('q='))
      return { base: tag.trim().toLowerCase().split('-')[0], q: q ? Number(q.trim().slice(2)) || 0 : 1 }
    })
    .filter((x) => x.base && x.q > 0)
    .sort((a, b) => b.q - a.q)
  for (const w of wanted) if (isLang(w.base)) return w.base
  return null
}

// drops the language so the link opens in the reader's language (src/proxy.ts), not the sender's
export function shareUrl(href: string): string {
  const u = new URL(href)
  return `${u.origin}${stripLang(u.pathname)}${u.search}${u.hash}`
}
