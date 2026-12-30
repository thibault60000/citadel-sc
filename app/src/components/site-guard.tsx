'use client'

import { useEffect } from 'react'
import { currentLang, t } from '@/i18n/runtime'
import { siteName } from '@/i18n/config'

// browser-side copy guard (server side in src/proxy.ts and src/lib/guard.ts): no save menu or drag on pictures, long
// copied passages carry their source, and the reuse terms in the console (site/garde.json of the data)
export function SiteGuard({ notes }: { notes: { style: string; texte: string }[] }) {
  useEffect(() => {
    console.log(`%c${siteName(currentLang())}`, 'font:700 28px system-ui;color:#f2c230')
    for (const n of notes) console.log(`%c${n.texte}`, n.style)

    const block = (e: Event) => {
      const el = e.target as HTMLElement | null
      if (el?.closest('img, picture, svg image, [data-art]')) e.preventDefault()
    }
    // a sentence or two is copied as is, longer text gets its source
    const copy = (e: ClipboardEvent) => {
      const text = document.getSelection()?.toString() ?? ''
      if (text.length < 280 || !e.clipboardData) return
      const url = `${location.origin}${location.pathname}`
      e.clipboardData.setData('text/plain', `${text}\n\n${t('— Source : La Citadelle, {url}. Reproduction et réutilisation interdites sans accord.', { url })}`)
      e.preventDefault()
    }
    document.addEventListener('contextmenu', block)
    document.addEventListener('dragstart', block)
    document.addEventListener('copy', copy)
    return () => {
      document.removeEventListener('contextmenu', block)
      document.removeEventListener('dragstart', block)
      document.removeEventListener('copy', copy)
    }
  }, [notes])
  return null
}
