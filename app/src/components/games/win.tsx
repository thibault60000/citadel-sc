'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from '@/components/link'
import { Icon, type IconName } from '@/components/icon'
import { Pic } from '@/components/pic'
import { useT } from '@/i18n/client'
import { nb } from '@/lib/ui'

// end of a daily game, in a window that fits the screen; the share squares spoil nothing

type ShareHow = 'copy' | 'share' | 'x' | 'bluesky'

function ShareButtons({ text, onShared }: { text: string; onShared: (how: ShareHow) => void }) {
  const t = useT()
  const [said, setSaid] = useState('')
  const [canShare, setCanShare] = useState(false)
  useEffect(() => setCanShare(typeof navigator.share === 'function'), [])
  const say = (s: string) => {
    setSaid(s)
    setTimeout(() => setSaid((x) => (x === s ? '' : x)), 2600)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      say(t('Résultat copié : colle-le où tu veux !'))
      onShared('copy')
    } catch {
      say(t('La copie n’a pas marché, sélectionne le texte à la main.'))
    }
  }
  const native = async () => {
    try {
      await navigator.share({ text })
      onShared('share')
    } catch {
      // closed
    }
  }
  const enc = encodeURIComponent(text)
  return (
    <div className="ctd-share">
      <button type="button" className="btn btn--primary ctd-share-copy" onClick={copy}>
        <Icon name="i-share" size={16} /> {t('Copier le résultat')}
      </button>
      <div className="ctd-share-actions">
        {canShare ? (
          <button type="button" className="btn btn--ghost" onClick={native}>
            {t('Partager…')}
          </button>
        ) : null}
        <a className="btn btn--ghost" href={`https://x.com/intent/post?text=${enc}`} target="_blank" rel="noopener noreferrer" onClick={() => onShared('x')}>
          X
        </a>
        <a
          className="btn btn--ghost"
          href={`https://bsky.app/intent/compose?text=${enc}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onShared('bluesky')}
        >
          Bluesky
        </a>
      </div>
      <p className="ctd-said" role="status">
        {said}
      </p>
    </div>
  )
}

// the last square is green when found
export function Squares({ tries, won, steps }: { tries: number; won: boolean; steps: number }) {
  const used = Math.min(tries, steps)
  return (
    <ol className="frg-squares" aria-hidden="true">
      {Array.from({ length: steps }, (_, i) => (
        <li key={i} className={i === used - 1 && won ? 'is-hit' : i < used ? 'is-miss' : undefined} />
      ))}
      {tries > steps ? <li className="frg-squares-more">+{tries - steps}</li> : null}
    </ol>
  )
}

export function AnswerCard({
  glow,
  image,
  name,
  sub,
  icon,
  width,
  picClass,
  scan,
  facts,
  href,
  linkLabel,
  onOpen,
}: {
  glow: string
  image: string | null | undefined
  name: string
  sub: ReactNode
  icon: IconName
  width: number
  picClass?: string
  scan?: boolean
  facts: [string, ReactNode][]
  href: string
  linkLabel: string
  onOpen: () => void
}) {
  return (
    <div className="ctd-card" style={{ '--glow': glow }}>
      <div className={`ctd-card-pic${picClass ? ` ${picClass}` : ''}`}>
        <Pic src={image} alt={name} icon={icon} width={width} eager />
        {scan ? <i className="ctd-card-scan" aria-hidden="true" /> : null}
      </div>
      <div className="ctd-card-body">
        <p className="ctd-card-maker">{sub}</p>
        <h3>{name}</h3>
        <dl>
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <Link href={href} className="btn btn--ghost ctd-card-link" onClick={onOpen}>
          <Icon name={icon} size={16} /> {linkLabel}
        </Link>
      </div>
    </div>
  )
}

export function GameWin({
  id,
  title,
  answer,
  lostKicker,
  tries,
  triesLabel,
  won,
  number,
  mode,
  rank,
  burst,
  card,
  board,
  share,
  onShared,
  onClose,
  children,
}: {
  // unique per game
  id: string
  // the same in every language
  title: string
  answer: string
  lostKicker: string
  tries: number
  // when the tries line is not « n essais »
  triesLabel?: string
  won: boolean
  number: number | null
  mode: 'daily' | 'free'
  // today's board place, once signed
  rank?: string | null
  burst?: ReactNode
  card: ReactNode
  board: ReactNode
  share: string
  onShared: (how: ShareHow) => void
  onClose: () => void
  children?: ReactNode
}) {
  const t = useT()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    box.current?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [onClose])
  return (
    <div className="ctd-win" role="dialog" aria-modal="true" aria-labelledby={id} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`ctd-win-box${won ? '' : ' ctd-win-box--lost'}`} ref={box} tabIndex={-1}>
        <button type="button" className="ctd-x" onClick={onClose} aria-label={t('Fermer')}>
          ×
        </button>
        <header className="ctd-win-head">
          {won ? burst : null}
          <p className="ctd-win-kicker">{won ? t('Cible identifiée !') : lostKicker}</p>
          <h2 id={id}>{won ? t('Trouvé en {tries} !', { tries: nb(tries, 'essai', 'essais') }) : answer}</h2>
        </header>
        <div className="ctd-win-grid">
          {card}
          <div className="ctd-win-side">
            {children}
            <section className="ctd-result" aria-label={t('Ton résultat')}>
              <div className="ctd-result-head">
                <span className="ctd-result-title">
                  {title}
                  {mode === 'daily' && number ? ` #${number}` : ''}
                </span>
                <span className="ctd-result-tries">{triesLabel ?? nb(tries, 'essai', 'essais')}</span>
                {rank ? <span className="ctd-result-rank">{rank}</span> : null}
              </div>
              {board}
              <ShareButtons text={share} onShared={onShared} />
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
