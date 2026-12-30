import Link from '@/components/link'
import { Suspense } from 'react'
import { Icon } from './icon'
import { HeaderHere, HeaderHereFallback } from './nav'
import { SearchPalette, SearchTrigger } from './search-palette'
import { RepoLink } from './repo-link'
import { ServerBanner } from './server-status'
import { LangSwitch } from './lang-switch'
import { currentLang, t } from '@/i18n/runtime'
import { LATEST } from '@/lib/changelog'
import { WhatsNewBanner, WhatsNewButton } from './whats-new'
import { siteName } from '@/i18n/config'

export function SiteHeader() {
  return (
    <>
      <ServerBanner />
      <header className="hdr">
        <div className="wrap hdr-inner">
          <Link className="brand" href="/" aria-label={t('{site}, accueil', { site: siteName(currentLang()) })}>
            <Icon name="i-logo" size={28} className="brand-mark" />
            {siteName(currentLang())}
          </Link>
          <Suspense fallback={<HeaderHereFallback />}>
            <HeaderHere />
          </Suspense>
          <SearchTrigger />
          <LangSwitch />
          <WhatsNewButton id={LATEST.id} label={t('Nouveautés')} />
          <RepoLink repo="site" label={t('Le code du site sur GitHub')} />
          <SearchPalette />
        </div>
      </header>
      <WhatsNewBanner id={LATEST.id} title={t(LATEST.title)} />
    </>
  )
}
