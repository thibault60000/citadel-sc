'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { track } from '@/lib/analytics/client'
import { Icon } from './icon'
import { useT } from '@/i18n/client'

// site-wide search shell: listens for ctrl+k, "/" and the buttons that ask for it; the palette and its matching
// download on first open (or as the pointer comes over the header field)
const load = () => import('./search-panel')
const SearchPanel = dynamic(() => load().then((m) => m.SearchPanel), { ssr: false })

export function SearchPalette() {
  const [open, setOpen] = useState<{ ask?: string; nonce: number } | null>(null)

  // ctrl+k, cmd+k or "/" anywhere; the header button sends an event
  useEffect(() => {
    const show = (ask?: string) => {
      setOpen((o) => ({ ask, nonce: (o?.nonce ?? 0) + 1 }))
      track('search_opened', { with_text: Boolean(ask) })
    }
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        show()
      }
    }
    const onOpen = (e: Event) => show((e as CustomEvent<string | undefined>).detail)
    window.addEventListener('keydown', onKey)
    window.addEventListener('open-search', onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('open-search', onOpen)
    }
  }, [])

  return open ? <SearchPanel ask={open.ask} nonce={open.nonce} onClose={() => setOpen(null)} /> : null
}

// the header field looks like an input and opens the palette
export function SearchTrigger() {
  const t = useT()
  const [mac, setMac] = useState(false)
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), [])
  const open = () => window.dispatchEvent(new CustomEvent('open-search'))
  return (
    <>
      <button type="button" className="hdr-search" onClick={open} onPointerEnter={() => void load()} onFocus={() => void load()} aria-label={t('Rechercher')}>
        <Icon name="i-search" size={16} />
        <span>{t('Rechercher…')}</span>
        <kbd>{mac ? '⌘' : 'Ctrl'} K</kbd>
      </button>
      <button type="button" className="hdr-search-mini" onClick={open} aria-label={t('Rechercher')}>
        <Icon name="i-search" size={20} />
      </button>
    </>
  )
}
