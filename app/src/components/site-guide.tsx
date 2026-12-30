'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { dropOldGuideKeys } from '@/lib/guide-version'
import { Icon } from './icon'
import { useT } from '@/i18n/client'

// the tour only opens on request: a full-screen layer on a first visit can be flagged as deceptive (Safe Browsing)
// its code is loaded when it opens
const load = () => import('./guide-tour')
const GuideTour = dynamic(() => load().then((m) => m.GuideTour), { ssr: false })

// page tours read this flag and wait while the site tour is open
const flag = (v: 'pending' | 'open' | 'done') => {
  document.documentElement.dataset.guide = v
  if (v === 'done') window.dispatchEvent(new Event('guide-closed'))
}

export function SiteGuide() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const show = () => {
      flag('open')
      setOpen(true)
    }
    window.addEventListener('open-guide', show)
    return () => window.removeEventListener('open-guide', show)
  }, [])

  useEffect(() => dropOldGuideKeys(), [])

  if (!open) return null
  return (
    <GuideTour
      onClose={() => {
        setOpen(false)
        flag('done')
      }}
    />
  )
}

export function GuideButton() {
  const t = useT()
  const open = () => window.dispatchEvent(new Event('open-guide'))
  return (
    <button type="button" className="ftr-guide" onClick={open} onMouseEnter={load}>
      <Icon name="i-help" size={14} />
      {t('Guide du site')}
    </button>
  )
}
