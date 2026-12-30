'use client'

import { useSyncExternalStore } from 'react'
import { THEME_EVENT, readTheme, writeTheme, type ThemeId } from '@/lib/theme'
import { Icon } from './icon'
import { useT } from '@/i18n/client'

const subscribe = (cb: () => void) => {
  window.addEventListener(THEME_EVENT, cb)
  return () => window.removeEventListener(THEME_EVENT, cb)
}
// the server renders dark, then the switch follows the browser's choice
const useTheme = () => useSyncExternalStore<ThemeId>(subscribe, readTheme, () => 'dark')

const THEMES: { id: ThemeId; label: string; icon: 'i-moon' | 'i-sun' }[] = [
  { id: 'dark', label: 'Sombre', icon: 'i-moon' },
  { id: 'light', label: 'Clair', icon: 'i-sun' },
]

export function ThemeSwitch() {
  const theme = useTheme()
  const tr = useT()
  return (
    <div className="mode-switch" role="radiogroup" aria-label={tr('Thème de l’affichage')}>
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={theme === t.id}
          className={theme === t.id ? 'is-on' : undefined}
          onClick={() => writeTheme(t.id)}
        >
          <Icon name={t.icon} size={13} />
          {tr(t.label)}
        </button>
      ))}
    </div>
  )
}
