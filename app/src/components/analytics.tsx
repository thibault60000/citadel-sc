'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { measured, setContext, startAnalytics, track } from '@/lib/analytics/client'
import { visitDays } from '@/lib/analytics/visits'
import { pageProps, pageType } from '@/lib/analytics/page'
import { stripLang } from '@/i18n/config'

// one page view per address (a filter change is a new view), with the page's kind; the visit context
// (reading mode, screen, installed app) goes with every event (lib/analytics)
export function Analytics() {
  const shown = usePathname()
  // the kind ignores the language prefix (/en/ships is a ship list like /ships)
  const path = stripLang(shown)
  const query = useSearchParams()
  const last = useRef('')
  // the previous page's kind in this visit
  const before = useRef<string | null>(null)

  useEffect(() => {
    const standalone = matchMedia('(display-mode: standalone)').matches
    const days = measured() ? visitDays() : 1
    setContext({
      screen: matchMedia('(max-width: 860px)').matches ? 'mobile' : 'ordinateur',
      installed: standalone,
      // distinct days this browser came in the last week, and whether it comes back
      visit_days_7d: days,
      returning: days >= 2,
      language: document.documentElement.lang || 'fr',
    })
    startAnalytics()
  }, [])

  useEffect(() => {
    const q = query.toString()
    const url = q ? `${path}?${q}` : path
    if (url === last.current) return
    last.current = url
    // the previous page in the visit, else the referring site, else nothing (direct)
    let from = before.current
    if (!from) {
      try {
        from = document.referrer && new URL(document.referrer).origin !== location.origin ? 'externe' : 'direct'
      } catch {
        from = 'direct'
      }
    }
    before.current = pageType(path)
    track('$pageview', {
      ...pageProps(path, query),
      from_page: from, // no query: a shared link (fleet, build) carries the player's choices
      $current_url: window.location.origin + path,
      $pathname: shown,
    })
  }, [path, query, shown])

  return null
}
