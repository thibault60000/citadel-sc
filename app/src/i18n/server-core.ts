// request language and catalogs on the server; the language lives in React's per-request cache (initLang in
// src/i18n/server.ts) or in withLang for API calls. Catalogs are read from disk on first use
import fs from 'node:fs'
import path from 'node:path'
import { AsyncLocalStorage } from 'node:async_hooks'
import { createHash } from 'node:crypto'
import { cache } from 'react'
import { DEFAULT_LANG, isLang, type Lang } from './config'
import { setSource, type Catalog } from './runtime'
import { dataPath } from '@/lib/data-dir'

export const store = cache((): { lang: Lang } => ({ lang: DEFAULT_LANG }))
// API routes have no [lang] segment, so they run inside withLang() (src/i18n/api.ts)
const apiLang = new AsyncLocalStorage<Lang>()

// ui (site words), content (our writing), data (texts that come with the data), game (community translations)
const catalogs = new Map<Lang, Catalog[]>()
function load(file: string): Catalog {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as Catalog
  } catch {
    return {}
  }
}
function catalogsOf(lang: Lang): Catalog[] {
  let c = catalogs.get(lang)
  if (!c) {
    const dir = path.join(process.cwd(), 'src', 'i18n', 'messages')
    c = [
      load(path.join(dir, `ui.${lang}.json`)),
      load(path.join(dir, `content.${lang}.json`)),
      load(dataPath('i18n', `${lang}.json`)),
      load(dataPath('l10n', `${lang}.json`)),
    ]
    catalogs.set(lang, c)
  }
  return c
}
// the browser gets the ui catalog plus short content and game texts (names, labels, titles) that client components
// show; long texts are translated on the server
const SHORT = 120
let browserKeys: string[] | null = null
const clientKeys = (): string[] => {
  if (!browserKeys) {
    try {
      browserKeys = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src', 'i18n', 'messages', 'client.json'), 'utf8')) as string[]
    } catch {
      browserKeys = []
    }
  }
  return browserKeys
}
const clientCatalogs = new Map<Lang, Catalog>()
function uiCatalog(lang: Lang): Catalog {
  let c = clientCatalogs.get(lang)
  if (!c) {
    const [ui, content, data, game] = catalogsOf(lang)
    c = { ...ui }
    for (const extra of [content, data, game]) for (const [k, v] of Object.entries(extra)) if (k.length <= SHORT && !c[k]) c[k] = v
    // long texts shown by client code (src/i18n/messages/client.json, from npm run i18n:extract)
    for (const k of clientKeys()) if (!c[k] && (content[k] || data[k])) c[k] = content[k] || data[k]
    clientCatalogs.set(lang, c)
    // server rendering of client components reads it here (src/i18n/client.tsx), the browser from
    // /i18n/<lang>.<version>.js, so the catalog never travels inside the pages
    ;((globalThis as CatalogHolder).__lcCatalogs ??= {})[lang] = c
  }
  return c
}

type CatalogHolder = typeof globalThis & { __lcCatalogs?: Partial<Record<Lang, Catalog>> }

// content hash in the file name, so browser and CDN cache it a year and a new translation is a new file
const versions = new Map<Lang, string>()
export function catalogVersion(lang: Lang): string {
  let v = versions.get(lang)
  if (!v) {
    v = createHash('sha1')
      .update(JSON.stringify(uiCatalog(lang)))
      .digest('hex')
      .slice(0, 10)
    versions.set(lang, v)
  }
  return v
}

// runs before the page's own code
export const catalogScript = (lang: Lang) =>
  `(globalThis.__lcCatalogs=globalThis.__lcCatalogs||{})[${JSON.stringify(lang)}]=${JSON.stringify(uiCatalog(lang))};`

// I18N_MISSES=<file> makes the server log untranslated texts there (translation scan)
if (process.env.I18N_MISSES) {
  const miss = ((globalThis as { __i18nMiss?: Set<string> }).__i18nMiss ??= new Set())
  const flush = () => fs.writeFileSync(`${process.env.I18N_MISSES}.${process.pid}.json`, JSON.stringify([...miss], null, 1))
  setInterval(flush, 2000).unref()
  process.on('exit', flush)
}

setSource({
  lang: () => apiLang.getStore() ?? store().lang,
  lookup: (lang, text) => {
    for (const c of catalogsOf(lang)) {
      const v = c[text]
      if (v) return v
    }
    return undefined
  },
})

// runs an API route in a language (/api/<lang>/…)
export function withLang<T>(lang: string | undefined, fn: () => T): T {
  return apiLang.run(isLang(lang) ? lang : DEFAULT_LANG, fn)
}
