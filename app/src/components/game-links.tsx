'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from '@/components/link'
import { useLang, useT } from '@/i18n/client'
import { msg } from '@/i18n/runtime'
import { track } from '@/lib/analytics/client'
import { dayKey } from '@/lib/citadle/game'
import { CitadleMark } from './citadle/mark'
import { FragmentMark } from './fragment/mark'
import { EchoMark } from './echo/mark'
import '@/styles/game-links.css'

// the three daily games in the launcher and as header shortcuts (only when the bar has room)
// a dot marks a game not played today in this browser

type GameId = 'citadle' | 'fragment' | 'echo'
const GAMES: { id: GameId; href: string; name: string; save: string; hint: string }[] = [
  {
    id: 'citadle',
    href: '/citadle',
    name: 'Citadle',
    save: 'citadle.game',
    hint: msg('Citadle : le vaisseau du jour, case par case'),
  },
  {
    id: 'fragment',
    href: '/fragment',
    name: 'Fragment',
    save: 'fragment.game.ships',
    hint: msg('Fragment : le vaisseau du jour sur un gros plan'),
  },
  {
    id: 'echo',
    href: '/echo',
    name: 'Écho',
    save: 'echo.game',
    hint: msg('Écho : le vaisseau du jour à son bruit'),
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

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

// names and marks when room allows, marks alone when short, nothing when even they do not fit
export function HeaderGames() {
  const t = useT()
  const lang = useLang()
  const done = useDone()
  const box = useRef<HTMLDivElement>(null)
  const ruler = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<'full' | 'marks' | 'none'>('none')
  useLayout(() => {
    const room = box.current
    const full = ruler.current
    if (!room || !full) return
    const measure = () => {
      const w = room.clientWidth
      // three squares and their gaps (game-links.css)
      setFit(w >= full.offsetWidth ? 'full' : w >= 116 ? 'marks' : 'none')
    }
    const watch = new ResizeObserver(measure)
    watch.observe(room)
    void document.fonts?.ready.then(measure)
    return () => watch.disconnect()
  }, [lang])
  const links = (names: boolean, live: boolean) =>
    GAMES.map((g) => (
      <Link
        key={g.id}
        href={g.href}
        className="hg-game"
        title={t(g.hint)}
        aria-label={names ? undefined : g.name}
        tabIndex={live ? undefined : -1}
        onClick={() => track('game_shortcut_opened', { game: g.id, from: 'header' })}
      >
        <span className="hg-mark">
          <Mark id={g.id} size={20} />
          {done && !done[g.id] ? <i className="hg-dot" title={t('Pas encore joué aujourd’hui')} /> : null}
        </span>
        {names ? <span className="hg-name">{g.name}</span> : null}
      </Link>
    ))
  return (
    <div className="hg" ref={box}>
      <div className="hg-ruler" ref={ruler} aria-hidden="true">
        {links(true, false)}
      </div>
      {fit !== 'none' ? (
        <nav className={`hg-games${fit === 'marks' ? ' is-marks' : ''}`} aria-label={t('Jeux du jour')}>
          {links(fit === 'full', true)}
        </nav>
      ) : null}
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
