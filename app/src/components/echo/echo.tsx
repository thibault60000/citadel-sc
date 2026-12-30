'use client'

import { useCallback, useMemo, useState } from 'react'
import Link from '@/components/link'
import { Icon } from '@/components/icon'
import { Loader } from '@/components/loader'
import { useT } from '@/i18n/client'
import { track } from '@/lib/analytics/client'
import { runOf } from '@/lib/citadle/store'
import { echoNumber, MAX_SOUNDS, type HintKey } from '@/lib/echo/game'
import { freshGame, loadGame, RECORD_KEY, saveGame, type EchoGame } from '@/lib/echo/store'
import type { FragmentItem } from '@/lib/fragment/game'
import { useHydrated } from '@/lib/local-store'
import { SignForm, Signed } from '@/components/games/board'
import { GameSide } from '@/components/games/side'
import { GuessInput } from '@/components/citadle/parts'
import { useDailyGame } from '@/components/games/daily'
import { GameDone, GameError, GameStatus, GameTop, GiveUp, GuessRows } from '@/components/games/play'
import { EchoMark } from './mark'
import { EchoPlayer } from './player'
import { EchoWin } from './win'
import '@/styles/citadle.css'
import '@/styles/fragment.css'
import '@/styles/echo.css'

// « Écho »: guess the ship of the day from its engine sounds (up to four), maker and size as optional hints
// only ships with sounds can be proposed; the answer and its clips stay on the server (api/echo)

const API = '/api/echo/board'
// server sounds and hints override those of the game in play
const more = (body: Partial<EchoGame>, base: EchoGame) => ({
  sounds: body.sounds || base.sounds,
  hints: body.hints ?? base.hints ?? {},
  listen: body.listen ?? base.listen,
})

export function EchoApp({ items }: { items: FragmentItem[] }) {
  const t = useT()
  const ready = useHydrated()
  const bySlug = useMemo(() => new Map(items.map((s) => [s.slug, s])), [items])
  const [autoplay, setAutoplay] = useState(false)
  const [pick, setPick] = useState(0)
  const empty = items.length === 0
  const g = useDailyGame<EchoGame, string>({
    name: 'echo',
    key: '',
    off: empty,
    number: echoNumber,
    fresh: freshGame,
    load: loadGame,
    save: saveGame,
    start: {},
    more,
    record: RECORD_KEY,
    board: API,
    ranked: true,
    onMove: () => setAutoplay(false),
    onReset: () => {
      setAutoplay(false)
      setPick(0)
    },
  })
  const { info, game, current, mode, rows, won, over, token, today, busy } = g
  const answer = current?.answer ? bySlug.get(current.answer) : undefined
  const count = current?.sounds || 1
  const heard = Math.min(pick, count - 1)
  const hints = current?.hints ?? {}
  const playing = runOf(token)
  const onPlay = useCallback((s: number) => track('echo_played', { step: s + 1 }), [])
  const onSelect = useCallback((i: number) => {
    setPick(i)
    setAutoplay(true)
  }, [])

  // the server sends the hint and keeps it in the token
  const [revealing, setRevealing] = useState<HintKey | null>(null)
  const revealHint = async (hint: HintKey) => {
    if (!current?.token || over || revealing) return
    setRevealing(hint)
    g.setError('')
    try {
      const res = await fetch('/api/echo/hint', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: current.token, hint }),
      })
      const body = (await res.json().catch(() => ({}))) as Partial<EchoGame>
      if (!res.ok || !body.token) throw new Error('refused')
      g.reveal({ token: body.token, hints: body.hints ?? {} })
      g.event('hint', { mode, hint })
    } catch {
      g.setError(t('Le serveur ne répond pas, réessaie dans un instant.'))
    } finally {
      setRevealing(null)
    }
  }

  const shown = [...rows].reverse()
  const before = info?.yesterday ? bySlug.get(info.yesterday) : undefined

  return (
    <div className="ctd frg eco">
      <GameTop
        mark={<EchoMark size={26} />}
        logo={
          <>
            É<em>CHO</em>
          </>
        }
        number={info?.number ?? null}
        free={mode === 'free'}
        other={{ href: '/fragment', title: t('Fragment : le vaisseau du jour sur un gros plan'), name: 'Fragment' }}
        next={t('Prochain son')}
        badge={Boolean(today.board?.open)}
      />

      <div className={`ctd-main${empty ? ' eco-solo' : ''}`}>
        <section className="ctd-play frg-play" aria-labelledby="eco-title">
          <div className="ctd-hero frg-hero">
            <p className="ctd-kicker">{mode === 'free' ? t('Partie libre, sans classement') : t('Le son du jour')}</p>
            <h1 id="eco-title">{t('Quel vaisseau fait ce bruit ?')}</h1>
            <p>
              {t(
                'Les moteurs d’un vaisseau ou d’un véhicule, tirés du jeu : jusqu’à {n} sons à écouter autant que tu veux. Coincé ? Révèle son constructeur ou sa taille.',
                { n: MAX_SOUNDS },
              )}
            </p>
          </div>

          {empty ? (
            <div className="eco-soon">
              <Icon name="i-sound" size={28} />
              <p>{t('Les sons des vaisseaux arrivent bientôt. Reviens dans quelques jours !')}</p>
              <Link href="/fragment" className="btn btn--ghost">
                {t('En attendant, joue à Fragment')}
              </Link>
            </div>
          ) : !ready || !current ? (
            <div className="ctd-wait">
              <Loader />
            </div>
          ) : (
            <>
              <EchoPlayer
                listen={current.listen ?? token}
                game={playing}
                count={count}
                index={heard}
                over={over}
                autoplay={autoplay}
                onSelect={onSelect}
                onPlay={onPlay}
              />

              {over ? null : (
                <ul className="eco-hints" aria-label={t('Les indices')}>
                  {(
                    [
                      { key: 'maker', icon: 'i-wrench', label: t('Constructeur'), value: hints.maker },
                      { key: 'size', icon: 'i-ship', label: t('Taille'), value: hints.size ? `S${hints.size}` : undefined },
                    ] as const
                  ).map((h) => (
                    <li key={h.key} className={`eco-hint${h.value ? ' is-on' : ''}`}>
                      <Icon name={h.icon} size={16} />
                      <span className="eco-hint-label">{h.label}</span>
                      {h.value ? (
                        <b>{h.value}</b>
                      ) : (
                        <button type="button" className="eco-hint-reveal" onClick={() => void revealHint(h.key)} disabled={!token || revealing != null}>
                          {revealing === h.key ? <Loader size="sm" /> : <Icon name="i-eye" size={14} />}
                          {t('Révéler')}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {over && answer ? (
                <GameDone
                  won={won}
                  tries={rows.length}
                  name={answer.name}
                  free={mode === 'free'}
                  busy={busy}
                  another={t('Un autre son')}
                  back={t('Revenir au son du jour')}
                  next={t('Prochain son dans')}
                  onOpen={() => g.setDialog(true)}
                  onFree={() => void g.startFree()}
                  onBack={g.backToDaily}
                />
              ) : (
                <>
                  <GuessInput
                    ships={items}
                    skip={g.skip}
                    busy={busy || !token}
                    onPick={(s) => void g.guess(s.slug)}
                    label={t('Propose un vaisseau ou un véhicule')}
                    placeholder={t('Tape le nom d’un vaisseau ou d’un véhicule…')}
                    none={t('Aucun vaisseau du jeu ne porte ce nom (ou tu l’as déjà proposé).')}
                  />
                  <GameError error={g.error} />
                </>
              )}

              <GameStatus
                tries={rows.length}
                over={over}
                back={mode === 'free' ? t('Revenir au son du jour') : null}
                onBack={g.backToDaily}
                giveUp={<GiveUp asked={g.giveUp} onAsk={g.setGiveUp} ranked={mode === 'daily'} busy={busy} onConfirm={() => void g.surrender()} />}
              />

              {shown.length ? (
                <GuessRows rows={shown} items={bySlug} won={won} fresh={g.fresh} game={mode} icon="i-ship" kind="ships" />
              ) : (
                <p className="ctd-empty">
                  {t(
                    'Monte le son et écoute bien : le grondement, le sifflement, le rythme des propulseurs. Passe d’un son à l’autre, ils viennent tous du même vaisseau.',
                  )}
                </p>
              )}
            </>
          )}
        </section>

        {empty ? null : (
          <GameSide
            game="echo"
            api={API}
            you={
              current
                ? { mode, ranked: true, tries: rows.length, won, over, token: game?.token ?? null, signed: game?.signed ?? null, number: info?.number ?? null }
                : null
            }
            board={{
              today,
              yesterday: g.yesterday,
              tab: g.tab,
              setTab: g.setTab,
              empty: t('Personne n’a encore reconnu le son du jour. À toi d’être le premier !'),
            }}
            onSigned={g.onSigned}
            tally={g.tally}
            yesterday={before ? { label: t('Le son d’hier'), name: before.name, href: before.href, image: before.image, icon: 'i-ship' } : null}
            how={[
              t('Chaque jour à minuit (heure de Paris), un nouveau son, le même pour tout le monde.'),
              t(
                'Le vaisseau a jusqu’à {n} sons (moteurs, propulseurs, postcombustion…) : tu les écoutes tous, dans l’ordre que tu veux, autant de fois que tu veux.',
                {
                  n: MAX_SOUNDS,
                },
              ),
              t('Deux indices sont cachés, son constructeur et sa taille : révèle-les quand tu veux, ou pas du tout.'),
              t('Au clavier : Espace pour écouter ou arrêter, 1 à {n} pour changer de son.', { n: MAX_SOUNDS }),
              t('Un essai raté te dit aussi si le constructeur et le type sont les bons, et si le vaisseau est plus grand ou plus petit.'),
              t('Seuls les vaisseaux dont on a les sons peuvent être proposés. Deux vaisseaux aux sons identiques comptent tous les deux comme bonne réponse.'),
            ]}
            onHelp={() => track('echo_help_opened')}
          />
        )}
      </div>

      {g.dialog && answer ? (
        <EchoWin
          item={answer}
          tries={rows.length}
          won={won}
          number={info?.number ?? null}
          mode={mode}
          rank={mode === 'daily' && today.board?.me ? t('#{rank} sur {n} aujourd’hui', { rank: today.board.me.rank, n: today.board.total }) : null}
          onClose={() => g.setDialog(false)}
        >
          {mode === 'daily' && won && game ? (
            game.signed ? (
              <Signed name={game.signed} tries={game.rows.length} />
            ) : today.board?.open && game.token ? (
              <SignForm game="echo" api={API} token={game.token} tries={game.rows.length} onSigned={g.onSigned} />
            ) : null
          ) : null}
        </EchoWin>
      ) : null}
    </div>
  )
}
