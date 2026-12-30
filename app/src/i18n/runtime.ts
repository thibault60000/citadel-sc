// render-time translation for server and browser; the French text is the key, and French is the fallback
// `msg()` marks French strings in data so `npm run i18n:extract` finds them; t() translates them where shown
// the current language comes from src/i18n/server.ts on the server and <I18nProvider> in the browser
import { DEFAULT_LANG, LANG_INFO, type Lang } from './config'

export type Vars = Record<string, string | number | null | undefined>
export type Catalog = Record<string, string>

interface Source {
  lang: () => Lang
  lookup: (lang: Lang, text: string) => string | undefined
}

let source: Source = { lang: () => DEFAULT_LANG, lookup: () => undefined }
export function setSource(s: Source) {
  source = s
}

export const currentLang = (): Lang => source.lang()
export const intlLocale = (lang: Lang = currentLang()) => LANG_INFO[lang].intl

// "{n} vaisseaux" + { n: 3 }
export function fill(text: string, vars?: Vars): string {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (all, k: string) => (vars[k] == null ? all : String(vars[k])))
}

export function translate(lang: Lang, text: string, vars?: Vars): string {
  if (lang === DEFAULT_LANG || !text) return fill(text, vars)
  const found = source.lookup(lang, text)
  if (found) return fill(found, vars)
  // catalogs store trimmed text ("achat dès {price}, " is "achat dès {price},")
  const core = text.trim()
  if (core !== text && core) {
    const inner = source.lookup(lang, core)
    if (inner) return fill(text.slice(0, text.indexOf(core)) + inner + text.slice(text.indexOf(core) + core.length), vars)
  }
  // set by the i18n scan to collect missing texts
  const miss = (globalThis as { __i18nMiss?: Set<string> }).__i18nMiss
  if (miss && /\p{L}{2}/u.test(text)) miss.add(text)
  return fill(text, vars)
}

export function t(text: string, vars?: Vars): string
export function t(text: string | null | undefined, vars?: Vars): string | null
export function t(text: string | null | undefined, vars?: Vars): string | null {
  if (text == null) return null
  return translate(currentLang(), text, vars)
}

export const msg = <T extends string>(text: T): T => text
