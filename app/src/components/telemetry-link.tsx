'use client'

import type { ReactNode } from 'react'
import Link from '@/components/link'
import { track } from '@/lib/analytics/client'

// link to /companion/telemetry, counted with the page it was clicked from
export function TelemetryLink({ from, hash, className, children }: { from: string; hash?: string; className?: string; children: ReactNode }) {
  return (
    <Link className={className} href={`/companion/telemetry${hash ? `#${hash}` : ''}`} onClick={() => track('telemetry_cta', { from })}>
      {children}
    </Link>
  )
}
