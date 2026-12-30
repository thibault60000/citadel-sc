import type { Metadata } from 'next'
import { initLang } from '@/i18n/server'
import { pageMeta } from './seo'

// generateMetadata of a page whose metadata only depends on the language (not in seo.ts: the proxy imports it)
export const staticMeta = (o: () => Parameters<typeof pageMeta>[0]) => async (): Promise<Metadata> => {
  await initLang()
  return pageMeta(o())
}
