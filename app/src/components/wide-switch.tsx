'use client'

import { useSyncExternalStore } from 'react'
import { WIDE_EVENT, wideChoice, writeWide } from '@/lib/wide'
import { Icon } from './icon'
import { useT } from '@/i18n/client'

const subscribe = (cb: () => void) => {
  window.addEventListener(WIDE_EVENT, cb)
  return () => window.removeEventListener(WIDE_EVENT, cb)
}
// the server renders extended, then the switch follows the browser's choice
const useWide = () => useSyncExternalStore<boolean>(subscribe, wideChoice, () => true)

const WIDTHS: { wide: boolean; label: string; icon: 'i-layout' | 'i-grid' }[] = [
  { wide: false, label: 'Standard', icon: 'i-layout' },
  { wide: true, label: 'Étendue', icon: 'i-grid' },
]

// marks a page that widens on a wide screen (src/styles/wide.css)
export function WidePage() {
  return <span data-wide-page="" hidden />
}

export function WideSwitch() {
  const wide = useWide()
  const t = useT()
  return (
    <div className="mode-switch" role="radiogroup" aria-label={t('Largeur des pages')}>
      {WIDTHS.map((w) => (
        <button
          key={w.label}
          type="button"
          role="radio"
          aria-checked={wide === w.wide}
          className={wide === w.wide ? 'is-on' : undefined}
          onClick={() => writeWide(w.wide)}
        >
          <Icon name={w.icon} size={13} />
          {t(w.label)}
        </button>
      ))}
    </div>
  )
}
