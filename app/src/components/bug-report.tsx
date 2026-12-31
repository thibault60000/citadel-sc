'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { BUG_REPORT } from './bug-ui'

// the panel (bug-panel.tsx) loads when the navigation asks for it
const BugPanel = dynamic(() => import('./bug-panel').then((m) => m.BugPanel), { ssr: false })

export function BugReport() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const toggle = () => setOpen((o) => !o)
    window.addEventListener(BUG_REPORT, toggle)
    return () => window.removeEventListener(BUG_REPORT, toggle)
  }, [])
  return open ? <BugPanel onClose={() => setOpen(false)} /> : null
}
