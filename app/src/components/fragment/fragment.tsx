'use client'

import { useEffect, useMemo, useState } from 'react'
import { Loader } from '@/components/loader'
import { Icon } from '@/components/icon'
import { useT } from '@/i18n/client'
import { fragmentNumber, isMode, MODES, RANKED, STEPS, type FragmentItem, type FragmentMode } from '@/lib/fragment/game'
import { freshGame, loadGame, loadMode, recordKey, saveGame, saveMode, type FragmentGame } from '@/lib/fragment/store'
import { useHydrated } from '@/lib/local-store'
import { SignForm, Signed } from '@/components/games/board'
import { GameSide } from '@/components/games/side'
import { GuessInput } from '@/components/citadle/parts'
import { useDailyGame } from '@/components/games/daily'
import { GameDone, GameError, GameStatus, GameTop, GiveUp, GuessRows } from '@/components/games/play'
import { MODE_ICON } from './modes'
import { FragmentMark } from './mark'
import { FragmentWin } from './win'
import '@/styles/citadle.css'
import '@/styles/fragment.css'

// « Fragment »: a close-up to recognise, widened after each wrong guess; modes are ships, FPS gear and places
// the answer and its source picture stay on the server (api/fragment); the browser only gets the current close-up

const picture = (token: string | null) => (token ? `/api/fragment/image?t=${encodeURIComponent(token)}` : null)
const boardApi = (m: FragmentMode) => (m === 'ships' ? '/api/fragment/board' : `/api/fragment/${m}/board`)

function Viewer({ token, step, over, alt }: { token: string | null; step: number; over: boolean; alt: string }) {
  const t = useT()
  const src = picture(token)
  const [loaded, setLoaded] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  return (
    <figure className={`frg-view${over ? ' is-over' : ''}`}>
      <div className="frg-frame">
        {src ? (
          // cut on the fly by the server, one picture per guess
          <img
            key={src}
            src={src}
            alt={alt}
            className={loaded === src ? 'is-in' : undefined}
            onLoad={() => setLoaded(src)}
            onError={() => setFailed(src)}
            draggable={false}
          />
        ) : null}
        {src && loaded !== src && failed !== src ? (
          <span className="frg-wait">
            <Loader size="sm" />
          </span>
        ) : null}
        {src && failed === src ? <span className="frg-wait">{t('L’image ne répond pas, recharge la page.')}</span> : null}
        <span className="frg-corners" aria-hidden="true" />
      </div>
      <figcaption className="frg-steps">
        <span className="frg-steps-label">{over ? t('Image entière') : t('Zoom {n} sur {max}', { n: step + 1, max: STEPS })}</span>
        <span className="frg-steps-bar" aria-hidden="true">
          {Array.from({ length: STEPS }, (_, i) => (
            <i key={i} className={i <= step ? 'is-on' : undefined} />
          ))}
        </span>
      </figcaption>
    </figure>
  )
}

export function FragmentApp({ items }: { items: Record<FragmentMode, FragmentItem[]> }) {
  const t = useT()
  const ready = useHydrated()
  const [kind, setKind] = useState<FragmentMode>('ships')
  const list = items[kind]
  const bySlug = useMemo(() => new Map(MODES.flatMap((m) => items[m]).map((s) => [s.slug, s])), [items])
  const ranked = RANKED.includes(kind)
  const api = boardApi(kind)
  const g = useDailyGame<FragmentGame, Record<FragmentMode, string>>({
    name: 'fragment',
    key: kind,
    number: fragmentNumber,
    fresh: (day) => freshGame(kind, day),
    load: (day) => loadGame(kind, day),
    save: saveGame,
    start: { mode: kind },
    record: recordKey(kind),
    board: api,
    ranked,
    props: { kind },
  })
  const { info, game, current, mode, rows, won, over, token, today, busy } = g

  // mode from the address (a shared gear or place result), else the last one played
  useEffect(() => {
    const asked = new URLSearchParams(location.search).get('mode')
    const m = isMode(asked) ? asked : loadMode()
    if (m) setKind(m)
  }, [])

  const answer = current?.answer ? bySlug.get(current.answer) : undefined
  const step = over ? STEPS - 1 : Math.min(rows.length, STEPS - 1)

  const switchKind = (m: FragmentMode) => {
    if (m === kind || busy) return
    g.event('kind_changed', { kind: m })
    saveMode(m)
    setKind(m)
    g.leave()
  }

  const shown = [...rows].reverse()
  const before = info?.yesterday ? bySlug.get(info.yesterday[kind]) : undefined
  const icon = MODE_ICON[kind]
  const copy = {
    ships: {
      kicker: t('Le fragment du jour'),
      title: t('Quel vaisseau se cache derrière ce fragment ?'),
      text: t('Un gros plan d’un vaisseau ou d’un véhicule, modèle de base. Chaque essai raté dézoome un peu : moins tu en fais, meilleure est ta place.'),
      label: t('Propose un vaisseau ou un véhicule'),
      placeholder: t('Tape le nom d’un vaisseau ou d’un véhicule…'),
      none: t('Aucun vaisseau ne porte ce nom (ou tu l’as déjà proposé).'),
      empty: t('Regarde bien les formes, les couleurs, une verrière ou un réacteur : chaque essai raté élargit l’image.'),
      yesterday: t('Le fragment d’hier'),
      nobody: t('Personne n’a encore trouvé le fragment du jour. À toi d’être le premier !'),
    },
    gear: {
      kicker: t('Le fragment FPS du jour'),
      title: t('Quelle arme ou armure se cache derrière ce fragment ?'),
      text: t('Un gros plan d’une arme FPS ou d’un torse d’armure, modèle de base. Chaque essai raté dézoome un peu.'),
      label: t('Propose une arme ou une armure'),
      placeholder: t('Tape le nom d’une arme ou d’une armure…'),
      none: t('Aucune arme ni armure ne porte ce nom (ou tu l’as déjà proposée).'),
      empty: t('Une crosse, un canon, une plaque d’épaule : chaque essai raté élargit l’image.'),
      yesterday: t('Le fragment FPS d’hier'),
      nobody: t('Personne n’a encore trouvé le fragment FPS du jour. À toi d’être le premier !'),
    },
    places: {
      kicker: t('Le lieu du jour'),
      title: t('Où a été prise cette image ?'),
      text: t(
        'Un morceau d’une ville, d’une station ou d’un avant-poste. Chaque essai raté dézoome un peu et te dit si tu es dans le bon système, sur la bonne planète, la bonne lune.',
      ),
      label: t('Propose un lieu'),
      placeholder: t('Tape le nom d’une ville, d’une station, d’un avant-poste…'),
      none: t('Aucun lieu ne porte ce nom (ou tu l’as déjà proposé).'),
      empty: t('Le sol, le ciel, la forme d’un bâtiment : chaque essai raté élargit l’image et te rapproche du bon endroit.'),
      yesterday: t('Le lieu d’hier'),
      nobody: t('Personne n’a encore trouvé le lieu du jour. À toi d’être le premier !'),
    },
  }[kind]

  return (
    <div className="ctd frg">
      <GameTop
        mark={<FragmentMark size={26} />}
        logo={
          <>
            FRAG<em>MENT</em>
          </>
        }
        number={info?.number ?? null}
        free={mode === 'free'}
        other={{ href: '/citadle', title: t('Citadle : le vaisseau du jour, case par case'), name: 'Citadle' }}
        next={t('Prochain fragment')}
        badge={ranked && Boolean(today.board?.open)}
      />

      <div className="ctd-main">
        <section className="ctd-play frg-play" aria-labelledby="frg-title">
          <div className="frg-modes" role="tablist" aria-label={t('Ce qu’il faut reconnaître')}>
            {MODES.map((m) => (
              <button key={m} type="button" role="tab" aria-selected={kind === m} onClick={() => switchKind(m)}>
                <Icon name={m === 'gear' ? 'i-helmet' : MODE_ICON[m]} size={16} />
                <span>
                  <b>{m === 'ships' ? t('Vaisseaux') : m === 'gear' ? t('Armes et armures') : t('Lieux')}</b>
                </span>
              </button>
            ))}
          </div>

          <div className="ctd-hero frg-hero">
            <p className="ctd-kicker">{mode === 'free' ? t('Partie libre, sans classement') : copy.kicker}</p>
            <h1 id="frg-title">{copy.title}</h1>
            <p>{copy.text}</p>
          </div>

          {!ready || !current ? (
            <div className="ctd-wait">
              <Loader />
            </div>
          ) : (
            <>
              <Viewer token={token} step={step} over={over} alt={over && answer ? answer.name : t('Le fragment à reconnaître')} />

              {over && answer ? (
                <GameDone
                  won={won}
                  tries={rows.length}
                  name={answer.name}
                  free={mode === 'free'}
                  busy={busy}
                  another={t('Un autre fragment')}
                  back={t('Revenir au fragment du jour')}
                  next={t('Prochain fragment dans')}
                  onOpen={() => g.setDialog(true)}
                  onFree={() => void g.startFree()}
                  onBack={g.backToDaily}
                />
              ) : (
                <>
                  <GuessInput
                    ships={list}
                    skip={g.skip}
                    busy={busy || !token}
                    onPick={(s) => void g.guess(s.slug)}
                    icon={icon}
                    label={copy.label}
                    placeholder={copy.placeholder}
                    none={copy.none}
                    thumbs={false}
                  />
                  <GameError error={g.error} />
                </>
              )}

              <GameStatus
                tries={rows.length}
                over={over}
                back={mode === 'free' ? t('Revenir au fragment du jour') : null}
                onBack={g.backToDaily}
                giveUp={<GiveUp asked={g.giveUp} onAsk={g.setGiveUp} ranked={mode === 'daily' && ranked} busy={busy} onConfirm={() => void g.surrender()} />}
              />

              {shown.length ? (
                <GuessRows rows={shown} items={bySlug} won={won} fresh={g.fresh} game={mode} icon={icon} kind={kind} />
              ) : (
                <p className="ctd-empty">{copy.empty}</p>
              )}
            </>
          )}
        </section>

        <GameSide
          game="fragment"
          api={api}
          you={
            current
              ? {
                  mode,
                  ranked,
                  tries: rows.length,
                  won,
                  over,
                  token: game?.token ?? null,
                  signed: game?.signed ?? null,
                  number: info?.number ?? null,
                }
              : null
          }
          board={
            ranked
              ? {
                  today,
                  yesterday: g.yesterday,
                  tab: g.tab,
                  setTab: g.setTab,
                  empty: copy.nobody,
                }
              : null
          }
          onSigned={g.onSigned}
          tally={g.tally}
          yesterday={before ? { label: copy.yesterday, name: before.name, href: before.href, image: before.image, icon } : null}
          how={[
            t('Chaque jour à minuit (heure de Paris), un nouveau gros plan, le même pour tout le monde.'),
            t('Chaque essai raté élargit l’image, en {n} étapes jusqu’à l’image entière.', { n: STEPS }),
            t(
              'Un essai raté te dit aussi si le constructeur et le type sont les bons, et pour un vaisseau si son rôle est le même ou proche et s’il est plus grand ou plus petit.',
            ),
            t('Les lieux : un essai raté te dit si le système, la planète, la lune et le type (ville, station, avant-poste) sont les bons.'),
            t('Toujours le modèle de base : jamais une peinture, une édition spéciale ni une variante cosmétique.'),
            t('Vaisseaux, armes et armures, lieux : chaque mode a son propre classement du jour.'),
          ]}
          onHelp={() => g.event('help_opened')}
        />
      </div>

      {g.dialog && answer ? (
        <FragmentWin
          item={answer}
          kind={kind}
          tries={rows.length}
          won={won}
          number={info?.number ?? null}
          mode={mode}
          rank={mode === 'daily' && ranked && today.board?.me ? t('#{rank} sur {n} aujourd’hui', { rank: today.board.me.rank, n: today.board.total }) : null}
          onClose={() => g.setDialog(false)}
        >
          {mode === 'daily' && ranked && won && game ? (
            game.signed ? (
              <Signed name={game.signed} tries={game.rows.length} />
            ) : today.board?.open && game.token ? (
              <SignForm game="fragment" api={api} token={game.token} tries={game.rows.length} onSigned={g.onSigned} />
            ) : null
          ) : null}
        </FragmentWin>
      ) : null}
    </div>
  )
}
