'use client'

import { useEffect } from 'react'
import { track } from '@/lib/analytics/client'
import type { AnalyticsEvent, EventProps } from '@/lib/analytics/events'

// sends an analytics event once a server-rendered page is shown
export function TrackView({ event, props }: { event: AnalyticsEvent; props: EventProps }) {
  const key = JSON.stringify(props)
  useEffect(() => {
    track(event, JSON.parse(key) as EventProps)
  }, [event, key])
  return null
}
