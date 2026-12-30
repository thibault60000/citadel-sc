'use client'

import { useSyncExternalStore } from 'react'
import { FOLD_EVENT, readFolds, toggleFold } from '@/lib/fold'
import { Icon } from './icon'
import { useT } from '@/i18n/client'

const subscribe = (cb: () => void) => {
  window.addEventListener(FOLD_EVENT, cb)
  return () => window.removeEventListener(FOLD_EVENT, cb)
}

// folds the section's .fold-body and remembers it (lib/fold.ts)
// CSS folds from the first paint; the button only follows for its label
export function FoldButton({ id, label }: { id: string; label: string }) {
  const t = useT()
  const folded = useSyncExternalStore(
    subscribe,
    () => readFolds().includes(id),
    () => false,
  )
  return (
    <button
      type="button"
      className="fold-btn"
      onClick={() => toggleFold(id)}
      aria-expanded={!folded}
      aria-controls={`fold-${id}`}
      aria-label={folded ? t('Afficher {label}', { label }) : t('Replier {label}', { label })}
      title={folded ? t('Afficher') : t('Replier')}
    >
      <Icon name="i-chevron" size={16} />
    </button>
  )
}
