'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from '@/components/link'
import { Icon } from '@/components/icon'
import { useT } from '@/i18n/client'
import { DiscordButton, DiscordLogo } from '@/components/discord-button'
import { stripLang } from '@/i18n/config'
import { authClient } from '@/lib/account/client'
import { startDiscordSignIn } from '@/lib/account/sync'
import { track } from '@/lib/analytics/client'
import { pageType } from '@/lib/analytics/page'
import { cleanName, MAX_NAME } from '@/lib/citadle/game'
import { loadName, saveName } from '@/lib/citadle/store'
import { nb } from '@/lib/ui'

// daily game boards (Citadle, Fragment, Écho), signing them and the pilot badge; shown by components/games/side.tsx

export type GameId = 'citadle' | 'fragment' | 'echo'

export interface Entry {
  rank: number
  name: string
  tries: number
  member: boolean
  at: string
  me?: true
}
export interface Board {
  open: boolean
  entries: Entry[]
  total: number
  // mean tries, one decimal
  average?: number | null
  me?: Entry | null
}

// api is the board route (/api/citadle/board, /api/fragment/board, /api/fragment/places/board)
export function useBoard(api: string, day: string | null, run: string | null) {
  const [board, setBoard] = useState<Board | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(async () => {
    if (!day) return
    try {
      const res = await fetch(`${api}?day=${day}${run ? `&run=${encodeURIComponent(run)}` : ''}`)
      if (!res.ok) throw new Error(String(res.status))
      setBoard(await res.json())
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [api, day, run])
  useEffect(() => {
    void load()
    // every minute while the page is visible
    const id = setInterval(() => {
      if (!document.hidden) void load()
    }, 60_000)
    return () => clearInterval(id)
  }, [load])
  return { board, failed, reload: load }
}

// the sign-in returns to the game; its progress stays in this browser meanwhile
function useDiscordSignIn() {
  const [busy, setBusy] = useState(false)
  const signIn = async () => {
    setBusy(true)
    track('discord_signin_started', { from: pageType(stripLang(location.pathname)) })
    if (!(await startDiscordSignIn(location.pathname + location.search))) setBusy(false)
  }
  return { busy, signIn }
}

// signed-in pseudo, else the sign-in; nothing on a server without accounts
export function PilotBadge() {
  const t = useT()
  const session = authClient.useSession()
  const { busy, signIn } = useDiscordSignIn()
  if (session.isPending) return null
  const user = session.data?.user
  if (user) {
    return (
      <Link href="/account" className="ctd-pilot" title={t('Connecté avec Discord')}>
        <DiscordLogo size={16} />
        <span>{user.name}</span>
      </Link>
    )
  }
  return (
    <button type="button" className="ctd-pilot ctd-pilot--out" onClick={() => void signIn()} disabled={busy} title={t('Se connecter avec Discord')}>
      <DiscordLogo size={16} />
      <span>{t('Se connecter')}</span>
    </button>
  )
}

export function DiscordNudge() {
  const t = useT()
  const session = authClient.useSession()
  const { busy, signIn } = useDiscordSignIn()
  if (session.isPending || session.data?.user) return null
  return (
    <div className="gs-discord">
      <p>{t('Connecte-toi avec Discord pour entrer au classement sous ton pseudo, avec la coche des pilotes vérifiés.')}</p>
      <DiscordButton small onClick={() => void signIn()} busy={busy} />
    </div>
  )
}

// signed-in players sign with their Discord pseudo, others with a name they choose
export function SignForm({ game, api, token, tries, onSigned }: { game: GameId; api: string; token: string; tries: number; onSigned: (name: string) => void }) {
  const t = useT()
  const session = authClient.useSession()
  const user = session.data?.user
  const discord = useDiscordSignIn()
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => setName(loadName()), [])
  const send = useCallback(
    async (given: string | null) => {
      if (busy) return
      setBusy(true)
      setError('')
      try {
        const res = await fetch(api, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ token, name: given }),
        })
        const body = (await res.json().catch(() => ({}))) as { name?: string; error?: string }
        if (res.ok && body.name) {
          // null means the Discord pseudo of a signed-in player
          track(`${game}_board_signed`, { member: given === null, tries })
          return onSigned(body.name)
        }
        const said: Record<string, string> = {
          taken: t('Ce nom est déjà au classement aujourd’hui, choisis-en un autre.'),
          member: t('Ton compte est déjà au classement aujourd’hui.'),
          done: t('Cette partie est déjà au classement.'),
          name: t('Choisis un nom de 2 à {n} caractères.', { n: MAX_NAME }),
          closed: t('Le classement n’est pas ouvert pour le moment.'),
        }
        setError(said[body.error ?? ''] ?? t('Le classement ne répond pas, réessaie dans un instant.'))
      } catch {
        setError(t('Le classement ne répond pas, réessaie dans un instant.'))
      } finally {
        setBusy(false)
      }
    },
    [game, api, token, tries, busy, onSigned, t],
  )
  if (session.isPending) return null
  if (user) {
    return (
      <div className="gs-sign">
        <div className="gs-sign-member">
          <span className="gs-sign-badge" aria-hidden="true">
            <DiscordLogo size={16} />
          </span>
          <b>{user.name}</b>
          <button type="button" className="gs-go" disabled={busy} onClick={() => send(null)}>
            {busy ? <span className="ctd-spin" aria-hidden="true" /> : null}
            {t('Entrer au classement')}
          </button>
        </div>
        {error ? <p className="gs-error">{error}</p> : null}
      </div>
    )
  }
  const clean = cleanName(name)
  return (
    <form
      className="gs-sign"
      onSubmit={(e) => {
        e.preventDefault()
        if (!clean) return setError(t('Choisis un nom de 2 à {n} caractères.', { n: MAX_NAME }))
        saveName(clean)
        void send(clean)
      }}
    >
      <div className="gs-sign-row">
        <input
          className="gs-input"
          value={name}
          maxLength={MAX_NAME}
          placeholder={t('Ton pseudo')}
          aria-label={t('Ton pseudo pour le classement')}
          onChange={(e) => setName(e.target.value)}
          autoComplete="nickname"
        />
        <button type="submit" className="gs-go" disabled={busy}>
          {busy ? <span className="ctd-spin" aria-hidden="true" /> : null}
          {t('Valider')}
        </button>
      </div>
      <button type="button" className="gs-discord-link" onClick={() => void discord.signIn()} disabled={discord.busy}>
        <DiscordLogo size={14} />
        {t('ou avec Discord, pour la coche des pilotes vérifiés')}
      </button>
      {error ? <p className="gs-error">{error}</p> : null}
    </form>
  )
}

export function Signed({ name, tries }: { name: string; tries: number }) {
  const t = useT()
  return (
    <p className="gs-signed">
      <Icon name="i-check" size={15} />
      <span>
        <b>{name}</b> · {t('au classement avec {tries}', { tries: nb(tries, 'essai', 'essais') })}
      </span>
    </p>
  )
}
