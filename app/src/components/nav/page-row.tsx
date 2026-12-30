'use client'

import type { MouseEvent } from 'react'
import Link from '@/components/link'
import type { App } from '@/lib/apps'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'
import { togglePin, usePins } from './pins'
import { Star } from './star'

export const toneVar = (tone: string) => ({ '--tone': `var(--${tone})` })

// a page in the panel or the phone menu: icon in its category's colour, name, line, and the favourite star
export function PageRow({ app, tone, here, sub, onGo }: { app: App; tone: string; here: boolean; sub?: boolean; onGo?: (e: MouseEvent) => void }) {
  const t = useT()
  const pinned = usePins().includes(app.href)
  const name = t(app.label)
  return (
    <div className={`nv-row${sub ? ' is-sub' : ''}${here ? ' is-here' : ''}`} style={toneVar(tone)}>
      <Link href={app.href} aria-current={here ? 'page' : undefined} onClick={onGo} title={sub ? t(app.hint) : undefined}>
        {sub ? null : <Icon name={app.icon} size={18} />}
        <span className="nv-text">
          <b>{name}</b>
          {sub ? null : <small>{t(app.hint)}</small>}
        </span>
      </Link>
      <button
        type="button"
        className={`nv-pin${pinned ? ' is-on' : ''}`}
        aria-pressed={pinned}
        onClick={() => togglePin(app.href)}
        title={pinned ? t('Retirer des favoris') : t('Ajouter aux favoris')}
        aria-label={pinned ? t('Retirer {name} des favoris', { name }) : t('Ajouter {name} aux favoris', { name })}
      >
        <Star filled={pinned} />
      </button>
    </div>
  )
}
