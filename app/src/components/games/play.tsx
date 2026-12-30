'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from '@/components/link'
import { Icon, type IconName } from '@/components/icon'
import { Pic } from '@/components/pic'
import { useLang, useT } from '@/i18n/client'
import { siteName } from '@/i18n/config'
import { untilNext } from '@/lib/citadle/game'
import { Countdown } from '@/components/citadle/parts'
import { PilotBadge } from '@/components/games/board'
import type { Clue, FragmentItem, FragmentMode } from '@/lib/fragment/game'
import { nb } from '@/lib/ui'
import { useCategory } from '@/components/fragment/category'

// ticks on its own so the page does not render every second
function NextIn() {
  // browser only; the server clock would mismatch at hydration
  const [left, setLeft] = useState(0)
  useEffect(() => {
    const tick = () => setLeft(untilNext())
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])
  return <Countdown ms={left} />
}

export function GameTop({
  mark,
  logo,
  number,
  free,
  other,
  next,
  badge,
}: {
  mark: ReactNode
  logo: ReactNode
  number: number | null
  free: boolean
  other: { href: string; title: string; name: string }
  next: string
  badge: boolean
}) {
  const t = useT()
  const site = siteName(useLang())
  return (
    <header className="ctd-top">
      <Link href="/" className="ctd-home" title={t('Revenir à {site}', { site })}>
        <Icon name="i-chevron" size={14} /> <span>{t('Revenir à {site}', { site })}</span>
      </Link>
      <p className="ctd-brand">
        {mark}
        <span className="ctd-logo">{logo}</span>
        {free ? <span className="ctd-no ctd-no--free">{t('Partie libre')}</span> : number ? <span className="ctd-no">#{number}</span> : null}
      </p>
      <div className="ctd-top-end">
        <Link href={other.href} className="frg-other" title={other.title}>
          {other.name}
          <Icon name="i-chevron" size={12} />
        </Link>
        <p className="ctd-next">
          <Icon name="i-clock" size={14} />
          <span className="ctd-next-label">{next}</span> <NextIn />
        </p>
        {badge ? <PilotBadge /> : null}
      </div>
    </header>
  )
}

export function GameDone({
  won,
  tries,
  name,
  free,
  busy,
  another,
  back,
  next,
  onOpen,
  onFree,
  onBack,
}: {
  won: boolean
  tries: number
  name: string
  free: boolean
  busy: boolean
  // labels of the free game button, the way back to the daily game and the clock
  another: string
  back: string
  next: string
  onOpen: () => void
  onFree: () => void
  onBack: () => void
}) {
  const t = useT()
  return (
    <div className={`ctd-done frg-done${won ? '' : ' ctd-done--lost'}`}>
      <div className="ctd-done-text">
        <p className="ctd-kicker">{won ? t('Trouvé en {tries}', { tries: nb(tries, 'essai', 'essais') }) : t('Réponse')}</p>
        <h2>{name}</h2>
        <div className="ctd-done-actions">
          <button type="button" className="btn btn--primary" onClick={onOpen}>
            <Icon name="i-eye" size={16} /> {t('Voir la fiche et partager')}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onFree} disabled={busy}>
            <Icon name="i-swap" size={16} /> {free ? another : t('Partie libre')}
          </button>
          {free ? (
            <button type="button" className="btn btn--ghost" onClick={onBack}>
              {back}
            </button>
          ) : null}
        </div>
        {free ? null : (
          <p className="muted ctd-done-next">
            {next} <NextIn />
          </p>
        )}
      </div>
    </div>
  )
}

export function GameError({ error }: { error: string | null | undefined }) {
  return error ? (
    <p className="ctd-error" role="alert">
      {error}
    </p>
  ) : null
}

// asked twice; quitting the daily game removes the player from the day's board (when it keeps one)
export function GiveUp({
  asked,
  onAsk,
  ranked,
  busy,
  onConfirm,
}: {
  asked: boolean
  onAsk: (v: boolean) => void
  ranked: boolean
  busy: boolean
  onConfirm: () => void
}) {
  const t = useT()
  return (
    <div className="ctd-giveup">
      {asked ? (
        <>
          <span>{ranked ? t('Abandonner te sort du classement du jour.') : t('Voir la réponse ?')}</span>
          <button type="button" className="btn btn--ghost" onClick={onConfirm} disabled={busy}>
            {t('Oui, montre-moi')}
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => onAsk(false)}>
            {t('Je continue')}
          </button>
        </>
      ) : (
        <button type="button" className="ctd-link" onClick={() => onAsk(true)}>
          {t('Abandonner')}
        </button>
      )}
    </div>
  )
}

// give up shows after three tries
export function GameStatus({
  tries,
  over,
  back,
  onBack,
  giveUp,
}: {
  tries: number
  over: boolean
  // back-to-daily label, shown in a free game
  back: string | null
  onBack: () => void
  giveUp: ReactNode
}) {
  const t = useT()
  return (
    <div className="ctd-status">
      <p className="ctd-tries">
        {tries ? nb(tries, 'essai', 'essais') : t('Aucun essai')}
        {back && !over ? (
          <button type="button" className="ctd-link" onClick={onBack}>
            {back}
          </button>
        ) : null}
      </p>
      {!over && tries >= 3 ? giveUp : null}
    </div>
  )
}

// last guess on top, each with what it told of the answer
export function GuessRows({
  rows,
  items,
  won,
  fresh,
  game,
  icon,
  kind,
}: {
  rows: { slug: string; clue: Clue }[]
  items: Map<string, FragmentItem>
  won: boolean
  fresh: string | null
  // changes between a daily and a free game so the rows animate anew
  game: string
  icon: IconName
  kind: FragmentMode
}) {
  const t = useT()
  return (
    <ol className="frg-rows" aria-label={t('Tes essais, le dernier en haut')}>
      {rows.map((r, i) => {
        const s = items.get(r.slug)
        if (!s) return null
        // the hit is the last guess, shown first
        const hit = won && i === 0
        return (
          <li key={`${game}-${r.slug}`} className={`frg-row${r.slug === fresh ? ' is-fresh' : ''}${hit ? ' is-won' : ''}`}>
            <span className="ctd-thumb">
              <Pic src={s.image} alt="" icon={icon} width={88} />
            </span>
            <b className="frg-row-name">{s.name}</b>
            {hit ? (
              <span className="frg-row-ok">
                <Icon name="i-check" size={14} /> {t('Trouvé')}
              </span>
            ) : (
              <Clues item={s} clue={r.clue} mode={kind} />
            )}
          </li>
        )
      })}
    </ol>
  )
}

// what a wrong guess shares with the answer (maker, category, way to the size;
// for a place, system, planet, moon and type)
function Clues({ item, clue, mode }: { item: FragmentItem; clue: Clue; mode: FragmentMode }) {
  const t = useT()
  const category = useCategory()
  const chips: { key: string; label: string; value: string; s: 'hit' | 'miss' | 'near'; way?: 'up' | 'down' }[] =
    mode === 'places'
      ? [
          { key: 'maker', label: t('Système'), value: item.maker ?? '?', s: clue.maker },
          { key: 'planet', label: t('Planète'), value: item.planet ?? '—', s: clue.planet ?? 'miss' },
          { key: 'moon', label: t('Lune'), value: item.moon ?? t('Aucune'), s: clue.moon ?? 'miss' },
          { key: 'cat', label: t('Type'), value: category(item.cat), s: clue.cat },
        ]
      : [
          { key: 'maker', label: mode === 'ships' ? t('Constructeur') : t('Fabricant'), value: item.maker ?? '?', s: clue.maker },
          { key: 'cat', label: mode === 'ships' ? t('Type') : t('Catégorie'), value: category(item.cat), s: clue.cat },
        ]
  if (clue.role) chips.push({ key: 'role', label: t('Rôle'), value: item.role ? t(item.role) : '?', s: clue.role })
  if (clue.size)
    chips.push({
      key: 'size',
      label: t('Taille'),
      value: item.size ? `S${item.size}` : '?',
      s: clue.size === 'same' ? 'hit' : 'miss',
      way: clue.size === 'same' ? undefined : clue.size,
    })
  return (
    <ul className="frg-clues">
      {chips.map((c) => (
        <li
          key={c.key}
          className={`frg-clue frg-clue--${c.s}`}
          aria-label={`${c.label} : ${c.value}, ${c.s === 'hit' ? t('Juste') : c.s === 'near' ? t('Proche') : t('Faux')}${c.way ? `, ${c.way === 'up' ? t('plus grand') : t('plus petit')}` : ''}`}
        >
          <small aria-hidden="true">{c.label}</small>
          <span aria-hidden="true">
            {c.value}
            {c.way ? <Icon name={c.way === 'up' ? 'i-arrow-up' : 'i-arrow-down'} size={12} /> : null}
          </span>
        </li>
      ))}
    </ul>
  )
}
