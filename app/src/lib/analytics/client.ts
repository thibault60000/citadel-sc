// PostHog analytics, set up so no consent banner is needed
//  - cookieless_mode 'always': nothing stored in the browser, visitors counted by a server-side hash, no profiles
//  - EU cloud through our own /ingest (next.config.ts), so the browser calls no third party
//  - no autocapture, replay or surveys, only the events in lib/analytics/events.ts
//  - the slim build (~50 KB) loads when the page is idle; earlier events wait in a queue
// the project key is public by design (it only sends events); localhost and robots send nothing
import type { PostHog } from 'posthog-js/dist/module.slim'
import type { AnalyticsEvent, EventProps } from './events'

const OWN_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY || process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN
const KEY = OWN_KEY || 'phc_CVBDYfHlcm38ciLh4ICsDI6nOMUfBsCsTxsb5Dx7Vr6'
// the default key only counts the live site: a copy hosted elsewhere sets its own
const LIVE = /(^|\.)citadelsc\.com$/
// keeps crawlers and test robots out of the numbers
const BOT = /bot|crawl|spider|slurp|lighthouse|preview|headless|playwright|puppeteer/i
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/

let client: PostHog | null = null
let started = false
const queue: { event: AnalyticsEvent; props?: EventProps; at: Date }[] = []

const enabled = () =>
  typeof window !== 'undefined' &&
  !LOCAL.test(location.hostname) &&
  (Boolean(OWN_KEY) || LIVE.test(location.hostname)) &&
  !navigator.webdriver &&
  !BOT.test(navigator.userAgent)

// a person, not a robot or a local copy
export const measured = enabled

export function track(event: AnalyticsEvent, props?: EventProps) {
  if (!enabled()) return
  if (client) client.capture(event, props)
  // queued with their own time until the library loads
  else if (queue.length < 60) queue.push({ event, props, at: new Date() })
}

// sent with every later event (reading mode, screen…)
const supers: EventProps = {}
export function setContext(props: EventProps) {
  Object.assign(supers, props)
  client?.register(props)
}

export function startAnalytics() {
  if (started || !enabled()) return
  started = true
  const load = () =>
    import('posthog-js/dist/module.slim')
      .then(({ default: posthog }) => {
        posthog.init(KEY, {
          api_host: '/ingest',
          ui_host: 'https://eu.posthog.com',
          defaults: '2026-08-30',
          cookieless_mode: 'always',
          person_profiles: 'never',
          // page views come from components/analytics.tsx, with their kind
          capture_pageview: false,
          // gives $prev_pageview_duration on $pageleave
          capture_pageleave: true,
          autocapture: false,
          capture_dead_clicks: false,
          capture_heatmaps: false,
          capture_performance: false,
          capture_exceptions: false,
          disable_session_recording: true,
          disable_surveys: true,
          disable_product_tours: true,
          disable_web_experiments: true,
          advanced_disable_flags: true,
        })
        posthog.register(supers)
        client = posthog
        for (const q of queue.splice(0)) posthog.capture(q.event, q.props, { timestamp: q.at })
      })
      .catch(() => {
        // blocked by an extension or offline; the site works without analytics
      })
  if ('requestIdleCallback' in window) requestIdleCallback(() => void load(), { timeout: 5000 })
  else setTimeout(() => void load(), 2500)
}
