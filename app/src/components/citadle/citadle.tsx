'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from '@/components/link'
import { Icon } from '@/components/icon'
import { Loader } from '@/components/loader'
import { Pic } from '@/components/pic'
import { useLang, useT } from '@/i18n/client'
import { siteName } from '@/i18n/config'
import { track } from '@/lib/analytics/client'
import { answerPool, compare, dayKey, dayNumber, shiftDay, twins, untilNext, type Cell, type CitadleShip } from '@/lib/citadle/game'
import { countDay, freshGame, loadGame, loadTally, runOf, saveGame, type DailyGame, type Row, type Tally } from '@/lib/citadle/store'
import { useHydrated } from '@/lib/local-store'
import { nb } from '@/lib/ui'
import { PilotBadge, SignForm, Signed, useBoard } from '@/components/games/board'
import { GameSide } from '@/components/games/side'
import { CitadleMark } from './mark'
import { Countdown, GuessInput, GuessRow, Legend } from './parts'
import { WinDialog } from './win'
import { GameError, GiveUp } from '@/components/games/play'
import '@/styles/citadle.css'

// daily guesses are checked by the server (the answer stays there until found); free games, with no board, run in the browser

interface Day {
  day: string
  number: number
  yesterday: string | null
}
interface Free {
  answer: CitadleShip
  rows: Row[]
  won: boolean
  gaveUp: boolean
}

// one empty list for every render, so `skip` stays the same set
const NO_ROWS: Row[] = []

export function Citadle({ ships }: { ships: CitadleShip[] }) {
  const t = useT()
  const lang = useLang()
  const ready = useHydrated()
  const bySlug = useMemo(() => new Map(ships.map((s) => [s.slug, s])), [ships])
  const [info, setInfo] = useState<Day | null>(null)
  const [game, setGame] = useState<DailyGame | null>(null)
  const [free, setFree] = useState<Free | null>(null)
  const [tally, setTally] = useState<Tally | null>(null)
  const [fresh, setFresh] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState(false)
  const [giveUp, setGiveUp] = useState(false)
  const [tab, setTab] = useState<'today' | 'yesterday'>('today')
  const [left, setLeft] = useState(0)

  // the server's day (and yesterday's ship), the browser's clock meanwhile
  const loadDay = useCallback(async () => {
    const local = dayKey()
    setInfo((i) => i ?? { day: local, number: dayNumber(local), yesterday: null })
    try {
      const res = await fetch('/api/citadle/day')
      if (!res.ok) return
      const d = (await res.json()) as Day
      setInfo(d)
    } catch {
      // offline: the browser's day
    }
  }, [])
  useEffect(() => {
    void loadDay()
    setTally(loadTally())
  }, [loadDay])
  useEffect(() => {
    if (info && game?.day !== info.day) setGame(loadGame(info.day))
  }, [info, game?.day])
  useEffect(() => {
    if (game) saveGame(game)
  }, [game])
  // countdown to the next ship; at midnight, the new day
  useEffect(() => {
    const tick = () => {
      const ms = untilNext()
      setLeft(ms)
      if (info && dayKey() !== info.day) void loadDay()
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [info, loadDay])

  const mode: 'daily' | 'free' = free ? 'free' : 'daily'
  const rows = free ? free.rows : (game?.rows ?? NO_ROWS)
  const won = free ? free.won : Boolean(game?.won)
  const over = won || (free ? free.gaveUp : Boolean(game?.gaveUp))
  const answer = free ? free.answer : game?.answer ? bySlug.get(game.answer) : undefined
  const skip = useMemo(() => new Set(rows.map((r) => r.slug)), [rows])
  const run = runOf(game?.token ?? null)
  const today = useBoard('/api/citadle/board', info?.day ?? null, run)
  const yesterday = useBoard('/api/citadle/board', tab === 'yesterday' && info ? shiftDay(info.day, -1) : null, null)
  const reloadToday = today.reload
  const onSigned = useCallback(
    (name: string) => {
      setGame((g) => (g ? { ...g, signed: name } : g))
      void reloadToday()
    },
    [reloadToday],
  )

  const finish = useCallback((day: string, tries: number | null) => {
    setTally((r) => (r ? countDay(r, day, shiftDay(day, -1), tries) : r))
  }, [])
  // the dialog opens once the last guess's tiles have turned
  const reveal = () => setTimeout(() => setDialog(true), 1250)
  // tracks every guess, and the first one as a game started
  const tried = (mode: 'daily' | 'free', n: number, cells: Cell[], ship: string, number?: number) => {
    if (n === 1) track('citadle_started', { mode, number })
    track('citadle_guess', { mode, try: n, hits: cells.filter((c) => c.s === 'hit').length, ship })
  }

  const guessDaily = async (s: CitadleShip, game: DailyGame, retry = true): Promise<void> => {
    const res = await fetch('/api/citadle/guess', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: game.token, slug: s.slug }),
    })
    const body = (await res.json().catch(() => ({}))) as {
      token?: string
      cells?: Cell[]
      answer?: string
      error?: string
      day?: string
    }
    // a new day began while the page was open, so start today's game
    if (res.status === 409 && body.error === 'day' && retry) {
      const day = body.day ?? dayKey()
      setInfo({ day, number: dayNumber(day), yesterday: null })
      void loadDay()
      return guessDaily(s, freshGame(day), false)
    }
    if (!res.ok || !body.token || !body.cells) {
      setError(body.error === 'again' ? t('Tu as déjà proposé ce vaisseau.') : t('Le serveur ne répond pas, réessaie dans un instant.'))
      return
    }
    const rows = [...game.rows, { slug: s.slug, cells: body.cells }]
    const found = Boolean(body.answer)
    tried('daily', rows.length, body.cells, s.slug, dayNumber(game.day))
    setGame({
      ...game,
      token: body.token,
      rows,
      won: found,
      answer: body.answer ?? null,
    })
    setFresh(s.slug)
    if (found) {
      finish(game.day, rows.length)
      // the days found in a row, this one counted (the record itself is updated by finish, after this render)
      const streak = tally?.last === shiftDay(game.day, -1) ? tally.streak + 1 : 1
      track('citadle_won', { mode: 'daily', tries: rows.length, number: dayNumber(game.day), streak })
      reveal()
      setTimeout(() => void today.reload(), 300)
    }
  }

  const guessFree = (s: CitadleShip) => {
    if (!free) return
    const cells = compare(s, free.answer)
    const found = twins(s, free.answer)
    tried('free', free.rows.length + 1, cells, s.slug)
    setFree({ ...free, rows: [...free.rows, { slug: s.slug, cells }], won: found })
    setFresh(s.slug)
    if (found) {
      track('citadle_won', { mode: 'free', tries: free.rows.length + 1 })
      reveal()
    }
  }

  const onPick = async (s: CitadleShip) => {
    if (busy || over) return
    setError('')
    if (free) return guessFree(s)
    if (!game) return
    setBusy(true)
    try {
      await guessDaily(s, game)
    } catch {
      setError(t('Le serveur ne répond pas, réessaie dans un instant.'))
    } finally {
      setBusy(false)
    }
  }

  const surrender = async () => {
    setGiveUp(false)
    if (free) {
      track('citadle_gave_up', { mode: 'free', tries: free.rows.length })
      setFree({ ...free, gaveUp: true })
      return setDialog(true)
    }
    if (!game) return
    setBusy(true)
    try {
      const res = await fetch('/api/citadle/guess', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: game.token, giveUp: true }),
      })
      const body = (await res.json()) as { token?: string; answer?: string }
      if (!res.ok || !body.answer) throw new Error('refused')
      setGame({ ...game, token: body.token ?? game.token, gaveUp: true, answer: body.answer })
      track('citadle_gave_up', { mode: 'daily', tries: game.rows.length, number: dayNumber(game.day) })
      finish(game.day, null)
      setDialog(true)
    } catch {
      setError(t('Le serveur ne répond pas, réessaie dans un instant.'))
    } finally {
      setBusy(false)
    }
  }

  const startFree = () => {
    const pool = answerPool(ships)
    const pick = pool[Math.floor(Math.random() * pool.length)]
    setFree({ answer: pick, rows: [], won: false, gaveUp: false })
    setFresh(null)
    setDialog(false)
    setError('')
    track('citadle_free')
  }
  const backToDaily = () => {
    setFree(null)
    setFresh(null)
    setDialog(false)
    setError('')
  }

  const yesterdayShip = info?.yesterday ? bySlug.get(info.yesterday) : undefined
  const site = siteName(lang)
  const shown = [...rows].reverse()

  return (
    <div className="ctd">
      <header className="ctd-top">
        <Link href="/" className="ctd-home" title={t('Revenir à {site}', { site })}>
          <Icon name="i-chevron" size={14} /> <span>{t('Revenir à {site}', { site })}</span>
        </Link>
        <p className="ctd-brand">
          <CitadleMark size={24} />
          <span className="ctd-logo">
            CITA<em>DLE</em>
          </span>
          {mode === 'daily' && info ? <span className="ctd-no">#{info.number}</span> : <span className="ctd-no ctd-no--free">{t('Partie libre')}</span>}
        </p>
        <div className="ctd-top-end">
          <p className="ctd-next">
            <Icon name="i-clock" size={14} />
            <span className="ctd-next-label">{t('Prochain vaisseau')}</span> <Countdown ms={left} />
          </p>
          {today.board?.open ? <PilotBadge /> : null}
        </div>
      </header>

      <div className="ctd-main">
        <section className="ctd-play" aria-labelledby="ctd-title">
          <div className="ctd-hero">
            <p className="ctd-kicker">{mode === 'daily' ? t('Le vaisseau du jour') : t('Partie libre, sans classement')}</p>
            <h1 id="ctd-title">{t('Quel vaisseau se cache aujourd’hui ?')}</h1>
            <p>
              {t(
                'Propose un vaisseau ou un véhicule : chaque case te dit si tu chauffes. Vert c’est juste, orange c’est proche, rouge c’est faux, et les flèches t’indiquent la direction.',
              )}
            </p>
          </div>

          {!ready || !game ? (
            <div className="ctd-wait">
              <Loader />
            </div>
          ) : over && answer ? (
            <div className={`ctd-done${won ? '' : ' ctd-done--lost'}`}>
              <span className="ctd-thumb ctd-thumb--lg">
                <Pic src={answer.image} alt="" icon="i-ship" width={160} />
              </span>
              <div className="ctd-done-text">
                <p className="ctd-kicker">{won ? t('Trouvé en {tries}', { tries: nb(rows.length, 'essai', 'essais') }) : t('Réponse')}</p>
                <h2>{answer.name}</h2>
                <div className="ctd-done-actions">
                  <button type="button" className="btn btn--primary" onClick={() => setDialog(true)}>
                    <Icon name="i-eye" size={16} /> {t('Voir la fiche et partager')}
                  </button>
                  {mode === 'daily' ? (
                    <button type="button" className="btn btn--ghost" onClick={startFree}>
                      <Icon name="i-swap" size={16} /> {t('Partie libre')}
                    </button>
                  ) : (
                    <>
                      <button type="button" className="btn btn--ghost" onClick={startFree}>
                        <Icon name="i-swap" size={16} /> {t('Un autre vaisseau')}
                      </button>
                      <button type="button" className="btn btn--ghost" onClick={backToDaily}>
                        {t('Revenir au vaisseau du jour')}
                      </button>
                    </>
                  )}
                </div>
                {mode === 'daily' ? (
                  <p className="muted ctd-done-next">
                    {t('Prochain vaisseau dans')} <Countdown ms={left} />
                  </p>
                ) : null}
              </div>
            </div>
          ) : (
            <>
              <GuessInput ships={ships} skip={skip} busy={busy} onPick={onPick} />
              <GameError error={error} />
            </>
          )}

          {ready && game ? (
            <>
              <div className="ctd-status">
                <Legend />
                <p className="ctd-tries">
                  {rows.length ? nb(rows.length, 'essai', 'essais') : t('Aucun essai')}
                  {mode === 'free' && !over ? (
                    <button type="button" className="ctd-link" onClick={backToDaily}>
                      {t('Revenir au vaisseau du jour')}
                    </button>
                  ) : null}
                </p>
              </div>

              {shown.length ? (
                <ol className="ctd-rows" aria-label={t('Tes essais, le dernier en haut')}>
                  {shown.map((r) => {
                    const s = bySlug.get(r.slug)
                    return s ? (
                      <GuessRow key={`${mode}-${r.slug}`} ship={s} cells={r.cells} fresh={r.slug === fresh} won={r.cells.every((c) => c.s === 'hit')} />
                    ) : null
                  })}
                </ol>
              ) : (
                <p className="ctd-empty">{t('Ton premier essai s’affichera ici. Un bon début : un vaisseau moyen, très répandu.')}</p>
              )}

              {!over && rows.length >= 3 ? <GiveUp asked={giveUp} onAsk={setGiveUp} ranked={mode === 'daily'} busy={busy} onConfirm={surrender} /> : null}
            </>
          ) : null}
        </section>

        <GameSide
          game="citadle"
          api="/api/citadle/board"
          you={
            game
              ? {
                  mode,
                  ranked: true,
                  tries: rows.length,
                  won,
                  over,
                  token: game.token,
                  signed: game.signed,
                  number: info?.number ?? null,
                }
              : null
          }
          board={{
            today,
            yesterday,
            tab,
            setTab: (k) => {
              if (k === 'yesterday' && tab !== 'yesterday') track('citadle_yesterday_viewed')
              setTab(k)
            },
            empty: t('Personne n’a encore trouvé le vaisseau du jour. À toi d’être le premier !'),
          }}
          onSigned={onSigned}
          tally={tally}
          yesterday={
            yesterdayShip
              ? { label: t('Le vaisseau d’hier'), name: yesterdayShip.name, href: yesterdayShip.href, image: yesterdayShip.image, icon: 'i-ship' }
              : null
          }
          how={[
            t('Un nouveau vaisseau ou véhicule chaque jour à minuit (heure de Paris), le même pour tout le monde.'),
            t('Chaque essai compare 8 caractéristiques : constructeur, type, carrière, rôle, taille, équipage, soute et longueur.'),
            t('Orange : le rôle partage un mot, ou le chiffre est tout près (une taille d’écart, un quart de plus ou de moins).'),
            t('Deux éditions aux caractéristiques identiques comptent toutes les deux comme la bonne réponse.'),
            t('Une fois trouvé, entre au classement et partage ta grille sans dévoiler la réponse.'),
          ]}
          onHelp={() => track('citadle_help_opened')}
        />
      </div>

      {dialog && answer ? (
        <WinDialog
          ship={answer}
          rows={rows}
          won={won}
          number={info?.number ?? null}
          mode={mode}
          rank={mode === 'daily' && today.board?.me ? t('#{rank} sur {n} aujourd’hui', { rank: today.board.me.rank, n: today.board.total }) : null}
          onClose={() => setDialog(false)}
        >
          {mode === 'daily' && won && game ? (
            game.signed ? (
              <Signed name={game.signed} tries={game.rows.length} />
            ) : today.board?.open && game.token ? (
              <SignForm game="citadle" api="/api/citadle/board" token={game.token} tries={game.rows.length} onSigned={onSigned} />
            ) : null
          ) : null}
        </WinDialog>
      ) : null}
    </div>
  )
}
