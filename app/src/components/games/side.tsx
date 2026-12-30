'use client'

import type { ReactNode } from 'react'
import { FloatTip } from '@/components/float-tip'
import Link from '@/components/link'
import { Icon, type IconName } from '@/components/icon'
import { Pic } from '@/components/pic'
import { useT } from '@/i18n/client'
import { intlLocale } from '@/i18n/runtime'
import type { Tally } from '@/lib/citadle/store'
import { nb, num } from '@/lib/ui'
import { DiscordNudge, SignForm, Signed, type Board, type Entry, type GameId } from './board'
import '@/styles/game-side.css'

// right-hand side of the daily games (Hangar look, design/HANGAR.md); under the game on a phone

const time = (iso: string) => new Date(iso).toLocaleTimeString(intlLocale(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })

interface YouState {
  // free games never reach the board
  mode: 'daily' | 'free'
  ranked: boolean
  tries: number
  won: boolean
  over: boolean
  token: string | null
  signed: string | null
  number: number | null
}

// playing, found (sign the board), ranked, given up, or played for fun
function You({ game, api, you, board, onSigned }: { game: GameId; api: string; you: YouState; board: Board | null; onSigned: (name: string) => void }) {
  const t = useT()
  const open = Boolean(board?.open)
  const me = board?.me ?? null
  let head: ReactNode
  let body: ReactNode = null
  let state = 'play'
  if (you.mode === 'free') {
    state = 'free'
    head = <b className="gs-you-big">{t('Partie libre')}</b>
    body = <p className="gs-you-text">{t('Sans classement : rejoue autant que tu veux.')}</p>
  } else if (!you.ranked) {
    state = 'free'
    head = (
      <b className="gs-you-big">
        {you.over
          ? you.won
            ? t('Trouvé en {tries}', { tries: nb(you.tries, 'essai', 'essais') })
            : t('Abandonné')
          : you.tries
            ? nb(you.tries, 'essai', 'essais')
            : t('À toi de jouer')}
      </b>
    )
    body = <p className="gs-you-text">{t('Sans classement : joue pour le plaisir.')}</p>
  } else if (you.won && (you.signed || me)) {
    state = 'ranked'
    head = (
      <span className="gs-you-rank">
        <b>#{me?.rank ?? '—'}</b>
        {board ? <small>{t('sur {n} aujourd’hui', { n: num(board.total) })}</small> : null}
      </span>
    )
    body = <Signed name={you.signed ?? me?.name ?? ''} tries={you.tries} />
  } else if (you.won) {
    state = 'won'
    head = <b className="gs-you-big">{t('Trouvé en {tries}', { tries: nb(you.tries, 'essai', 'essais') })}</b>
    body = open && you.token ? <SignForm game={game} api={api} token={you.token} tries={you.tries} onSigned={onSigned} /> : null
  } else if (you.over) {
    state = 'lost'
    head = <b className="gs-you-big">{t('Abandonné')}</b>
    body = <p className="gs-you-text">{t('Hors classement aujourd’hui. Prochaine chance à minuit.')}</p>
  } else {
    head = <b className="gs-you-big">{you.tries ? nb(you.tries, 'essai', 'essais') : t('À toi de jouer')}</b>
    body = (
      <>
        <p className="gs-you-text">{t('Trouve-le pour entrer au classement du jour : moins d’essais, meilleure place.')}</p>
        {open ? <DiscordNudge /> : null}
      </>
    )
  }
  return (
    <section className={`gs-card gs-you gs-you--${state}`} aria-labelledby={`${game}-you`}>
      <p className="gs-label" id={`${game}-you`}>
        {you.mode === 'daily' && you.number ? t('Ta partie · #{n}', { n: you.number }) : t('Ta partie')}
      </p>
      {head}
      {body}
    </section>
  )
}

// Discord check badge, explained on hover, focus or tap
function Certified() {
  const t = useT()
  const label = t('Compte Discord certifié')
  return (
    <FloatTip label={label} button={<Icon name="i-check" size={9} />} className="gs-member" width={190}>
      {label}
    </FloatTip>
  )
}

function Line({ e }: { e: Entry }) {
  return (
    <li className={`gs-row${e.me ? ' is-me' : ''}`}>
      <span className="gs-row-n">{e.rank}</span>
      <span className="gs-row-name">
        <span>{e.name}</span>
        {e.member ? <Certified /> : null}
      </span>
      <span className="gs-row-tries">{e.tries}</span>
      <span className="gs-row-at">{time(e.at)}</span>
    </li>
  )
}

function BoardView({ board, failed, empty }: { board: Board | null; failed: boolean; empty: string }) {
  const t = useT()
  if (failed && !board) return <p className="gs-note">{t('Le classement ne répond pas pour le moment.')}</p>
  if (!board) return <p className="gs-note">{t('Chargement du classement…')}</p>
  if (!board.open) return <p className="gs-note">{t('Le classement n’est pas ouvert pour le moment.')}</p>
  if (!board.entries.length) return <p className="gs-note">{empty}</p>
  const podium = board.entries.filter((e) => e.rank <= 3).slice(0, 3)
  const rest = board.entries.slice(podium.length)
  const mine = board.me && !board.entries.some((e) => e.me) ? board.me : null
  return (
    <>
      <p className="gs-sum">
        <span>{nb(board.total, 'pilote', 'pilotes')}</span>
        {board.average ? <span>{t('{n} essais en moyenne', { n: num(board.average, 1) })}</span> : null}
      </p>
      <ol className="gs-podium">
        {podium.map((e, i) => (
          <li key={`${e.rank}-${e.name}`} className={`gs-step gs-step--${i + 1}${e.me ? ' is-me' : ''}`}>
            <span className="gs-step-n">{e.rank}</span>
            <span className="gs-step-name" title={e.name}>
              {e.name}
              {e.member ? <Certified /> : null}
            </span>
            <span className="gs-step-tries">{nb(e.tries, 'essai', 'essais')}</span>
          </li>
        ))}
      </ol>
      {rest.length ? (
        <div className="gs-list">
          <p className="gs-row gs-row--head" aria-hidden="true">
            <span>#</span>
            <span>{t('Pilote')}</span>
            <span>{t('Essais')}</span>
            <span>{t('Heure')}</span>
          </p>
          <ol className="gs-rows" tabIndex={0} aria-label={t('La suite du classement')}>
            {rest.map((e) => (
              <Line key={`${e.rank}-${e.name}`} e={e} />
            ))}
          </ol>
        </div>
      ) : null}
      {mine ? (
        <ol className="gs-rows gs-rows--me" aria-label={t('Ta place')}>
          <Line e={mine} />
        </ol>
      ) : null}
    </>
  )
}

function TallyView({ tally }: { tally: Tally }) {
  const t = useT()
  const most = Math.max(1, ...tally.dist)
  const cells: [string, string][] = [
    [t('Parties'), num(tally.played)],
    [t('Trouvés'), tally.played ? `${Math.round((tally.won / tally.played) * 100)} %` : '—'],
    [t('Série'), num(tally.streak)],
    [t('Record'), num(tally.best)],
  ]
  return (
    <>
      <dl className="gs-nums">
        {cells.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {tally.won ? (
        <ol className="gs-dist" aria-label={t('Essais par partie gagnée')}>
          {tally.dist.map((n, i) => (
            <li key={i}>
              <span>{i === 9 ? '10+' : i + 1}</span>
              <i style={{ width: `${Math.max(4, (n / most) * 100)}%` }} className={n ? 'is-on' : undefined}>
                {n || ''}
              </i>
            </li>
          ))}
        </ol>
      ) : null}
    </>
  )
}

interface SideBoard {
  today: { board: Board | null; failed: boolean }
  yesterday: { board: Board | null; failed: boolean }
  tab: 'today' | 'yesterday'
  setTab: (tab: 'today' | 'yesterday') => void
  empty: string
}

export function GameSide({
  game,
  api,
  you,
  board,
  onSigned,
  noBoard,
  tally,
  yesterday,
  how,
  onHelp,
}: {
  game: GameId
  // board route, for signing
  api: string
  you: YouState | null
  // null when the mode has no board
  board: SideBoard | null
  noBoard?: ReactNode
  onSigned: (name: string) => void
  tally: Tally | null
  yesterday: { label: string; name: string; href: string; image: string | null; icon: IconName } | null
  how: string[]
  onHelp: () => void
}) {
  const t = useT()
  return (
    <aside className="gs" aria-label={t('Classement et statistiques')}>
      {you ? <You game={game} api={api} you={you} board={board?.today.board ?? null} onSigned={onSigned} /> : null}

      <section className="gs-card gs-board" aria-labelledby={`${game}-board`}>
        <header className="gs-head">
          <h2 id={`${game}-board`}>{t('Classement')}</h2>
          {board ? (
            <div className="gs-tabs" role="tablist" aria-label={t('Jour du classement')}>
              {(['today', 'yesterday'] as const).map((k) => (
                <button key={k} type="button" role="tab" aria-selected={board.tab === k} onClick={() => board.setTab(k)}>
                  {k === 'today' ? t('Aujourd’hui') : t('Hier')}
                </button>
              ))}
            </div>
          ) : null}
        </header>
        {board ? (
          board.tab === 'today' ? (
            <BoardView board={board.today.board} failed={board.today.failed} empty={board.empty} />
          ) : (
            <BoardView board={board.yesterday.board} failed={board.yesterday.failed} empty={t('Personne au classement d’hier.')} />
          )
        ) : (
          <div className="gs-note">{noBoard}</div>
        )}
      </section>

      {tally ? (
        <section className="gs-card" aria-labelledby={`${game}-tally`}>
          <h2 className="gs-label" id={`${game}-tally`}>
            {t('Tes statistiques')}
          </h2>
          <TallyView tally={tally} />
        </section>
      ) : null}

      {yesterday ? (
        <section className="gs-card gs-yesterday">
          <span className="gs-thumb">
            <Pic src={yesterday.image} alt="" icon={yesterday.icon} width={160} />
          </span>
          <span>
            <small className="gs-label">{yesterday.label}</small>
            <Link href={yesterday.href}>{yesterday.name}</Link>
          </span>
        </section>
      ) : null}

      <details className="gs-card gs-how" onToggle={(e) => e.currentTarget.open && onHelp()}>
        <summary>
          <Icon name="i-help" size={15} /> {t('Comment jouer')}
        </summary>
        <ul>
          {how.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </details>
    </aside>
  )
}
