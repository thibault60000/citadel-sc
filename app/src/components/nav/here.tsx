'use client'

import { useEffect, useRef } from 'react'
import Link from '@/components/link'
import { appsOf } from '@/lib/apps'
import { useT } from '@/i18n/client'
import { HeaderGames } from '../game-links'
import { Icon } from '../icon'
import { openPages } from './open'
import { toneVar } from './page-row'
import { useHere, useKind } from './use-here'

// useSearchParams bails a static page out of server rendering up to its Suspense: each piece has a fallback drawn
// from the path alone, so nothing moves at hydration

// in the header of a computer: the category in its colour, the page, then the games of the day when there is room
export const HeaderHere = () => <HereLine kind={useKind()} />
export const HeaderHereFallback = () => <HereLine kind={null} />

function HereLine({ kind }: { kind: string | null }) {
  const t = useT()
  const { current } = useHere(kind)
  return (
    <div className="dk">
      {current ? (
        <button type="button" className="dk-here" style={toneVar(current.sector.tone)} onClick={() => openPages(current.sector.id)}>
          <small>{t(current.sector.label)}</small>
          <b>{t(current.label)}</b>
        </button>
      ) : null}
      <HeaderGames />
    </div>
  )
}

// at the top of a page on a phone: its category, back to it in the menu, and the other pages of the category
export const PhoneHere = () => <PhoneTabs kind={useKind()} />
export const PhoneHereFallback = () => <PhoneTabs kind={null} />

function PhoneTabs({ kind }: { kind: string | null }) {
  const t = useT()
  const { current } = useHere(kind)
  const row = useRef<HTMLElement>(null)
  // the current tab in view, without moving the page itself
  useEffect(() => {
    const el = row.current
    const on = el?.querySelector<HTMLElement>('[aria-current]')
    if (el && on) el.scrollLeft = on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2
  }, [current])
  if (!current) return null
  const { sector } = current
  return (
    <div className="ph" style={toneVar(sector.tone)}>
      <button type="button" className="ph-cat" onClick={() => openPages(sector.id)}>
        <span className="ph-ico">
          <Icon name={sector.icon} size={18} />
        </span>
        {t(sector.label)}
        <Icon name="i-chevron" size={13} />
      </button>
      <nav className="ph-tabs" ref={row} aria-label={t('Pages de la catégorie')}>
        {appsOf(sector).map((a) => (
          <Link key={a.href} href={a.href} aria-current={a.href === current.href ? 'page' : undefined}>
            {t(a.label)}
          </Link>
        ))}
      </nav>
    </div>
  )
}
