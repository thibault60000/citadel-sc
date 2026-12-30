'use client'

import type { ReactNode } from 'react'
import { openPages } from './nav/open'

// opens the navigation on a category, or on every page without one (components/nav/)
export function OpenApps({ className, label, sector, children }: { className?: string; label?: string; sector?: string; children: ReactNode }) {
  return (
    <button type="button" className={className} aria-label={label} onClick={() => openPages(sector)}>
      {children}
    </button>
  )
}
