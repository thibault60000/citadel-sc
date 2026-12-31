'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import Link from '@/components/link'
import { useT } from '@/i18n/client'
import { msg } from '@/i18n/runtime'
import { track } from '@/lib/analytics/client'
import { dayKey } from '@/lib/citadle/game'
import { CitadleMark } from './citadle/mark'
import { FragmentMark } from './fragment/mark'
import { EchoMark } from './echo/mark'
import { Icon } from './icon'
import '@/styles/game-links.css'

// the three daily games, in the header's menu and in the menu of a phone
// a dot marks a game not played today in this browser

type GameId = 'citadle' | 'fragment' | 'echo'
const GAMES: { id: GameId; href: string; name: string; hint: string; pitch: string }[] = [
  {
    id: 'citadle',
    href: '/citadle',
    name: 'Citadle',
    hint: msg('Citadle : le vaisseau du jour, case par case'),
    pitch: msg('Le vaisseau du jour, case par case'),
  },
  {
    id: 'fragment',
    href: '/fragment',
    name: 'Fragment',
    hint: msg('Fragment : le vaisseau du jour sur un gros plan'),
    pitch: msg('À reconnaître sur un gros plan'),
  },
  {
    id: 'echo',
    href: '/echo',
    name: 'Écho',
    hint: msg('Écho : le vaisseau du jour à son bruit'),
    pitch: msg('À reconnaître au bruit de ses moteurs'),
  },
]

const Mark = ({ id, size }: { id: GameId; size: number }) =>
  id === 'citadle' ? <CitadleMark size={size} /> : id === 'fragment' ? <FragmentMark size={size} /> : <EchoMark size={size} />

// null until browser storage was read
function useDone(): Record<GameId, boolean> | null {
  const [done, setDone] = useState<Record<GameId, boolean> | null>(null)
  useEffect(() => {
    const today = dayKey()
    const read = (key: string) => {
      try {
        const g = JSON.parse(localStorage.getItem(key) ?? 'null') as { day?: string; won?: boolean; gaveUp?: boolean } | null
        return Boolean(g && g.day === today && (g.won || g.gaveUp))
      } catch {
        return false
      }
    }
    setDone({ citadle: read('citadle.game'), fragment: read('fragment.game.ships'), echo: read('echo.game') })
  }, [])
  return done
}

// one button in the header for the three games, and their menu
export function GamesMenu() {
  const t = useT()
  const done = useDone()
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const id = useId()
  useEffect(() => setOpen(false), [path])
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      box.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', out)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', out)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  const dot = (g: GameId) => (done && !done[g] ? <i className="hg-dot" title={t('Pas encore joué aujourd’hui')} /> : null)
  return (
    <div className="hg" ref={box}>
      <button
        type="button"
        className={`hg-btn${open ? ' is-open' : ''}`}
        aria-expanded={open}
        aria-controls={id}
        aria-label={t('Jeux du jour')}
        onClick={() => setOpen(!open)}
      >
        {GAMES.map((g) => (
          <span key={g.id} className="hg-mark">
            <Mark id={g.id} size={20} />
            {dot(g.id)}
          </span>
        ))}
        <span className="hg-label">{t('Jeux du jour')}</span>
        <Icon name="i-chevron" size={13} className="hg-chev" />
      </button>
      <nav className="hg-menu" id={id} aria-label={t('Jeux du jour')} hidden={!open}>
        {GAMES.map((g) => (
          <Link
            key={g.id}
            href={g.href}
            onClick={() => {
              track('game_shortcut_opened', { game: g.id, from: 'header' })
              setOpen(false)
            }}
          >
            <span className="hg-mark">
              <Mark id={g.id} size={30} />
              {dot(g.id)}
            </span>
            <span>
              <b>{g.name}</b>
              <small>{t(g.pitch)}</small>
            </span>
          </Link>
        ))}
      </nav>
    </div>
  )
}

// in a phone drawer, the three games on one row above its foot
export function DrawerGames({ onClose }: { onClose: () => void }) {
  const t = useT()
  const done = useDone()
  return (
    <nav className="zd-games" aria-label={t('Jeux du jour')}>
      {GAMES.map((g) => (
        <Link
          key={g.id}
          href={g.href}
          title={t(g.hint)}
          onClick={() => {
            track('game_shortcut_opened', { game: g.id, from: 'drawer' })
            onClose()
          }}
        >
          <span className="hg-mark">
            <Mark id={g.id} size={24} />
            {done && !done[g.id] ? <i className="hg-dot" title={t('Pas encore joué aujourd’hui')} /> : null}
          </span>
          <span className="zd-game-text">
            <small>{done?.[g.id] ? t('Jeu du jour · joué') : t('Jeu du jour')}</small>
            <b>{g.name}</b>
          </span>
        </Link>
      ))}
    </nav>
  )
}
