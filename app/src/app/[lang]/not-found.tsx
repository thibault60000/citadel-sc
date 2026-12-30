import { NotFoundView } from '@/components/not-found-view'
import { SiteChrome } from '@/components/site-chrome'
import { initLang } from '@/i18n/server'

export default async function NotFound() {
  await initLang()
  return (
    <SiteChrome>
      <NotFoundView />
    </SiteChrome>
  )
}
