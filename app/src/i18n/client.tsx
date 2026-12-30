'use client'

// browser i18n; <I18nProvider> (root layout) holds the language, useT() reads the catalog
// long content is translated on the server and reaches client components already translated
import { createContext, use, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_LANG, localePath, type Lang } from './config'
import { setSource, translate, type Catalog, type Vars } from './runtime'

interface Ctx {
  lang: Lang
  catalog: Catalog
}
const NONE: Catalog = {}
const I18nCtx = createContext<Ctx>({ lang: DEFAULT_LANG, catalog: NONE })

// not a prop, or it would travel with every page and prefetch; the browser loads /i18n/<lang>.<version>.js from
// the head, the server uses src/i18n/server-core.ts, both on globalThis.__lcCatalogs
const loaded = (lang: Lang): Catalog => (globalThis as { __lcCatalogs?: Partial<Record<Lang, Catalog>> }).__lcCatalogs?.[lang] ?? NONE

// the language for code outside components (t(), num(), intlLocale()…). The browser shows one page, so a variable does,
// event handlers included; the server draws several pages at once, so it asks React which one is being drawn.
// Inside a useMemo that works too, but React logs a warning in development: use useT() and useLang() there
const onServer = typeof window === 'undefined'
let current: Ctx = { lang: DEFAULT_LANG, catalog: NONE }
// eslint-disable-next-line react-hooks/rules-of-hooks -- use() may be called from any function run during a render
const drawnLang = (): Lang => use(I18nCtx).lang
setSource({ lang: () => (onServer ? drawnLang() : current.lang), lookup: (lang, text) => loaded(lang)[text] })

export function I18nProvider({ lang, version, children }: { lang: Lang; version: string; children: ReactNode }) {
  // client-rendered pages (an error, the 404 shell) never ran the head script, so fetch it
  const [, ready] = useState(0)
  useEffect(() => {
    if (lang === DEFAULT_LANG || (globalThis as { __lcCatalogs?: object }).__lcCatalogs?.[lang as never]) return
    const s = document.createElement('script')
    s.src = `/i18n/${lang}.${version}.js`
    s.onload = () => ready((n) => n + 1)
    document.head.append(s)
  }, [lang, version])
  const catalog = loaded(lang)
  const value = useMemo(() => ({ lang, catalog }), [lang, catalog])
  if (!onServer) current = value
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>
}

export const useLang = (): Lang => useContext(I18nCtx).lang

export function useT() {
  const { lang } = useContext(I18nCtx)
  return (text: string, vars?: Vars) => translate(lang, text, vars)
}

export function useHref() {
  const lang = useLang()
  return (href: string) => localePath(lang, href)
}
