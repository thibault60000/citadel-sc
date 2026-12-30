import { Suspense, type ReactNode } from 'react'
import { AccountSync } from '@/components/account-sync'
import { BugReport } from '@/components/bug-report'
import { CartFab } from '@/components/cart-fab'
import { CompareFab } from '@/components/compare-buttons'
import { Nav, NavFallback, PhoneHere, PhoneHereFallback } from '@/components/nav'
import { PanelDismiss } from '@/components/panel-dismiss'
import { ScrollHide } from '@/components/scroll-hide'
import { SectionScroll } from '@/components/section-scroll'
import { SiteFooter } from '@/components/site-footer'
import { SiteGuide } from '@/components/site-guide'
import { SiteHeader } from '@/components/site-header'
import { TimerFab } from '@/components/timer-fab'
import { t } from '@/i18n/runtime'
import { compareFamilies } from '@/lib/compare/build'

export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    // .shell keeps the room of the rail and its panel (styles/side-nav.css)
    <div className="shell">
      <PanelDismiss />
      <ScrollHide />
      <SectionScroll />
      <a className="sr-only" href="#contenu">
        {t('Aller au contenu')}
      </a>
      <Suspense fallback={<NavFallback />}>
        <Nav />
      </Suspense>
      <SiteHeader />
      <main id="contenu" className="page">
        <div className="wrap">
          <Suspense fallback={<PhoneHereFallback />}>
            <PhoneHere />
          </Suspense>
          {children}
        </div>
      </main>
      <SiteFooter />
      <div className="fabs">
        <CompareFab families={compareFamilies()} />
        <CartFab />
        <TimerFab />
      </div>
      <SiteGuide />
      <AccountSync />
      <BugReport />
    </div>
  )
}
