'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { UI } from './bug-ui'
import { Icon } from './icon'
import { useT } from '@/i18n/client'

// the panel (bug-panel.tsx) loads on the first click, or as the pointer comes over the badge
const load = () => import('./bug-panel')
const BugPanel = dynamic(() => load().then((m) => m.BugPanel), { ssr: false })

export function BugReport() {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted) return null

  return (
    <>
      {createPortal(
        <button
          type="button"
          className={`bug-pill${open ? ' is-open' : ''}`}
          onClick={() => setOpen(!open)}
          onPointerEnter={() => void load()}
          aria-expanded={open}
          title={t('Signaler un bug ou donner un avis')}
          {...{ [UI]: '' }}
        >
          <Icon name="i-alert" size={15} />
          <span>{t('Bug ou avis ?')}</span>
        </button>,
        document.body,
      )}
      {open ? <BugPanel onClose={() => setOpen(false)} /> : null}
    </>
  )
}
