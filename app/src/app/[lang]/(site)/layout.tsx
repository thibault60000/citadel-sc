import type { ReactNode } from 'react'
import { SiteChrome } from '@/components/site-chrome'
import { initLang } from '@/i18n/server'

export default async function SiteLayout({ children }: { children: ReactNode }) {
  await initLang()
  return <SiteChrome>{children}</SiteChrome>
}
