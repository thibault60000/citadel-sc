'use client'
// organisations need a signed-in player: Discord, or test accounts on a developer's machine
import { useState } from 'react'
import { useT } from '@/i18n/client'
import { DiscordButton } from '@/components/discord-button'
import { startDiscordSignIn } from '@/lib/account/sync'
import { postJson } from './org-ui'

export function SignInGate({ devNames }: { devNames: string[] | null }) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  return (
    <div className="org-gate panel">
      <p className="org-kicker">{t('Connexion Discord obligatoire')}</p>
      <h2>{t('Rejoins ou crée ton organisation')}</h2>
      <p className="muted">
        {t(
          'Les organisations réunissent des joueurs : il faut savoir qui est qui. Connecte-toi avec Discord, ton pseudo sert de nom de membre. Rien n’est publié sur ton serveur Discord.',
        )}
      </p>
      <DiscordButton
        busy={busy}
        onClick={async () => {
          setBusy(true)
          if (!(await startDiscordSignIn(location.pathname + location.search))) setBusy(false)
        }}
      />
      {devNames ? (
        <div className="org-dev">
          <p className="org-kicker">{t('Comptes de test (machine de développement)')}</p>
          <div className="chips">
            {devNames.map((n) => (
              <button
                key={n}
                type="button"
                className="btn btn--ghost"
                onClick={async () => {
                  const out = await postJson('/api/orgs/dev-login', { name: n })
                  if (out.ok) location.reload()
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

// switch test account (developer's machine only)
export function DevSwitch({ names, current }: { names: string[]; current: string }) {
  return (
    <div className="org-devbar" aria-label="dev">
      <span className="org-kicker">DEV</span>
      {names.map((n) => (
        <button
          key={n}
          type="button"
          aria-pressed={n === current}
          onClick={async () => {
            await fetch('/api/auth/sign-out', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
            const out = await postJson('/api/orgs/dev-login', { name: n })
            if (out.ok) location.reload()
          }}
        >
          {n}
        </button>
      ))}
    </div>
  )
}
