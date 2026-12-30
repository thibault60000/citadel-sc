// page language on the server, from the [lang] segment (next/root-params), set by initLang for the rest of the render
// catalogs and the API routes' language live in src/i18n/server-core.ts
import { lang as rootLang } from 'next/root-params'
import { DEFAULT_LANG, isLang, type Lang } from './config'
import { store } from './server-core'

export { catalogVersion } from './server-core'

// call it first in each layout, page and generateMetadata
export async function initLang(): Promise<Lang> {
  let l: string | undefined
  try {
    l = await rootLang()
  } catch {
    l = undefined
  }
  const lang = isLang(l) ? l : DEFAULT_LANG
  store().lang = lang
  return lang
}
