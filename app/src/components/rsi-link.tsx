'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useT } from '@/i18n/client'
import { modelName } from '@/lib/ships/model-name'

// RSI's page cannot be filled from here, so a click copies the ship model; the visitor ticks « All ships » and
// pastes it in the search
export function RsiLink({ href, ship, className, children }: { href: string; ship: string; className?: string; children: ReactNode }) {
  const t = useT()
  const model = modelName(ship)
  const [state, setState] = useState<'copied' | 'manual' | null>(null)

  useEffect(() => {
    if (!state) return
    const id = setTimeout(() => setState(null), 12_000)
    return () => clearTimeout(id)
  }, [state])

  const copy = () => {
    // the link opens in a new tab at once; the copy only needs the click
    navigator.clipboard
      ?.writeText(model)
      .then(() => setState('copied'))
      .catch(() => setState('manual'))
    if (!navigator.clipboard) setState('manual')
  }

  return (
    <>
      <a className={className} href={href} target="_blank" rel="noopener noreferrer" onClick={copy}>
        {children}
      </a>
      {state ? (
        <span className="rsi-hint" role="status">
          {state === 'copied'
            ? t('Nom copié : « {name} ». Sur RSI, coche « All ships » et colle-le dans la recherche.', { name: model })
            : t('Sur RSI, coche « All ships » et cherche « {name} ».', { name: model })}
        </span>
      ) : null}
    </>
  )
}
