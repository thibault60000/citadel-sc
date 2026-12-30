'use client'

import { useEffect, useState } from 'react'
import Link from '@/components/link'
import { useT } from '@/i18n/client'
import { localStore, useHydrated } from '@/lib/local-store'
import { SEEN_RELEASE } from '@/lib/release-seen'
import { Icon } from './icon'

// last patch-notes release (lib/changelog.ts) read in this browser; a new release brings the marks back
const seen = localStore<string>(SEEN_RELEASE, '', (v) => (typeof v === 'string' ? v : ''))

// true until `id` is opened or its banner closed, and before hydration (WN_BOOT and the stylesheet hide
// what readers should not see)
function useUnseen(id: string) {
  const hydrated = useHydrated()
  const last = seen.use()
  return !hydrated || last !== id
}

// the notes page marks the release read shortly after showing; its « new » tag stays meanwhile
export function MarkSeen({ id, label }: { id: string; label: string }) {
  const [fresh, setFresh] = useState(false)
  useEffect(() => {
    if (seen.get() === id) return
    setFresh(true)
    const timer = setTimeout(() => seen.set(id), 1500)
    return () => clearTimeout(timer)
  }, [id])
  return fresh ? <span className="clog-new-tag">{label}</span> : null
}

// always shown, with a dot while the last release is unread
export function WhatsNewButton({ id, label }: { id: string; label: string }) {
  const unseen = useUnseen(id)
  return (
    <Link href="/changelog" className={`wn-btn${unseen ? ' wn-btn--new' : ''}`} aria-label={unseen ? `${label} (new)` : label} title={label}>
      <Icon name="i-news" size={16} />
      {unseen ? <span className="wn-label">{label}</span> : null}
      {unseen ? <span className="wn-dot" aria-hidden="true" /> : null}
    </Link>
  )
}

// once per release
export function WhatsNewBanner({ id, title }: { id: string; title: string }) {
  const t = useT()
  const unseen = useUnseen(id)
  const [shut, setShut] = useState(false)
  if (!unseen || shut) return null
  return (
    <div className="wn-banner" role="status">
      <div className="wrap wn-banner-in">
        <span className="wn-pill">{t('Nouveau')}</span>
        <span className="wn-text">
          <b>{title}</b>
        </span>
        <Link href="/changelog" className="wn-go">
          <span className="wn-go-text">{t('Voir les nouveautés')}</span> →
        </Link>
        <button type="button" className="wn-x" aria-label={t('Fermer')} onClick={() => (seen.set(id), setShut(true))}>
          ×
        </button>
      </div>
    </div>
  )
}

export function WhatsNewDot({ id }: { id: string }) {
  return useUnseen(id) ? <span className="wn-dot wn-dot--inline" aria-hidden="true" /> : null
}
