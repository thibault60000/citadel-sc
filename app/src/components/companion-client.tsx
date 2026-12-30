'use client'

import type { ReactNode } from 'react'
import { track } from '@/lib/analytics/client'

// a plain link to the installer, counted on the way
export function DownloadLink({
  href,
  os,
  from,
  className,
  children,
}: {
  href: string
  os: 'windows' | 'linux'
  from: string
  className?: string
  children: ReactNode
}) {
  return (
    <a className={className} href={href} download onClick={() => track('desktop_download', { os, from })}>
      {children}
    </a>
  )
}
