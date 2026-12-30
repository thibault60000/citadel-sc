'use client'

import { useEffect, useState } from 'react'
import { authClient } from '@/lib/account/client'
import { accountOn, hasSyncedData, lastUser, rememberName, rememberUser, setAccountOn, useSyncStatus } from '@/lib/account/sync'
import { ALL_GROUPS, wipeSynced } from '@/lib/backup'
import { useHref, useT } from '@/i18n/client'
import { stripLang } from '@/i18n/config'
import { track } from '@/lib/analytics/client'
import { pageType } from '@/lib/analytics/page'
import { AccountSaved } from './account-saved'
import { DiscordButton } from './discord-button'
import { FileBackup } from './data-backup'
import { InlineConfirm } from './floating'
import '@/styles/account.css'

export function AccountPanel() {
  const t = useT()
  const href = useHref()
  const session = authClient.useSession()
  const sync = useSyncStatus()
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // this browser holds another account's data, so ask before merging
  const [foreign, setForeign] = useState(false)
  const user = session.data?.user

  const adopt = (id: string) => {
    rememberUser(id)
    setForeign(false)
    setAccountOn(true)
    window.dispatchEvent(new Event('citadelle:account'))
    // signed in from another page: go back there (only a path of this site)
    const back = new URLSearchParams(location.search).get('back')
    track('discord_signin_completed', { from: back && /^\/(?!\/)/.test(back) ? pageType(stripLang(back.split('?')[0])) : 'account' })
    if (back && /^\/(?!\/)/.test(back)) setTimeout(() => location.replace(back), 400)
  }
  // back from Discord or already signed in, so the browser starts keeping its copy
  useEffect(() => {
    if (user) rememberName(user.name)
    if (!user || accountOn()) return
    const prev = lastUser()
    if (prev && prev !== user.id && hasSyncedData()) setForeign(true)
    else adopt(user.id)
  }, [user])
  // Discord sent the player back with an error (refused or failed)
  useEffect(() => {
    if (new URLSearchParams(location.search).get('error')) setMsg(t('Connexion annulée ou impossible. Tu peux réessayer.'))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival (`t` is a new function at every render)
  }, [])

  const signIn = async () => {
    setBusy(true)
    track('discord_signin_started', { from: 'account' })
    const res = await authClient.signIn.social({ provider: 'discord', callbackURL: href('/account'), errorCallbackURL: href('/account') })
    if (res.error) {
      setBusy(false)
      setMsg(t('Connexion annulée ou impossible. Tu peux réessayer.'))
    }
  }
  const signOut = async (erase = false) => {
    await authClient.signOut()
    setAccountOn(false)
    window.dispatchEvent(new Event('citadelle:account'))
    if (erase) {
      wipeSynced()
      location.reload()
      return
    }
    setMsg(t('Déconnecté. Tes données restent dans ce navigateur.'))
  }
  const remove = async () => {
    const res = await authClient.deleteUser()
    if (res.error) return setMsg(t('Suppression impossible pour l’instant : reconnecte-toi puis réessaie.'))
    setAccountOn(false)
    window.dispatchEvent(new Event('citadelle:account'))
    setMsg(t('Compte supprimé, avec sa copie en ligne. Tes données restent dans ce navigateur.'))
  }

  if (session.isPending && !user) return <p className="muted">{t('Chargement…')}</p>

  return (
    <div className="acc">
      {user && foreign ? (
        <section className="panel block acc-card" role="alert">
          <h2>{t('Cet appareil contient les données d’un autre compte')}</h2>
          <p>{t('Les fusionner avec ce compte, ou les effacer de cet appareil avant de synchroniser ? Le premier compte garde sa copie en ligne.')}</p>
          <div className="acc-act">
            <button type="button" className="btn" onClick={() => (wipeSynced(), adopt(user.id), location.reload())}>
              {t('Effacer cet appareil puis synchroniser')}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => adopt(user.id)}>
              {t('Fusionner quand même')}
            </button>
          </div>
        </section>
      ) : user ? (
        <section className="panel block acc-card">
          <div className="acc-who">
            <span className="acc-pic" aria-hidden="true">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <b>{user.name}</b>
              <p className="muted">
                {t('Connecté avec Discord')}
                {sync.state === 'error' ? ` · ${t('synchronisation impossible, nouvel essai bientôt')}` : ''}
              </p>
            </div>
          </div>
          <div className="acc-act">
            <button type="button" className="btn btn--ghost" onClick={() => void signOut()}>
              {t('Se déconnecter')}
            </button>
            <InlineConfirm
              label={t('Se déconnecter et effacer cet appareil')}
              question={t('Effacer tes données de cet appareil ? Elles restent dans ton compte.')}
              yes={t('Effacer')}
              onConfirm={() => void signOut(true)}
            />
            <InlineConfirm
              label={t('Supprimer mon compte')}
              question={t('Supprimer le compte et sa copie en ligne ?')}
              yes={t('Supprimer')}
              onConfirm={() => void remove()}
            />
          </div>
        </section>
      ) : (
        <section className="panel block acc-card">
          <h2>{t('Garde tes données sur tous tes appareils')}</h2>
          <p>
            {t(
              'Connecte-toi avec Discord : ta flotte, tes chaînes CCU, ton suivi Wikelo, tes minuteurs, tes raffinages et tes préférences sont enregistrés dans ton compte. Le site reste utilisable sans compte, et tes données restent d’abord dans ton navigateur.',
            )}
          </p>
          <div className="acc-act">
            <DiscordButton onClick={() => void signIn()} busy={busy} />
          </div>
        </section>
      )}
      {user && !foreign ? <AccountSaved /> : null}
      {msg ? (
        <p role="status" className="acc-msg">
          {msg}
        </p>
      ) : null}
      <section className="panel block acc-card">
        <h2>{t('Sauvegarde dans un fichier')}</h2>
        <p className="muted">{t('Avec ou sans compte, tu peux aussi garder tes données dans un fichier chez toi.')}</p>
        <FileBackup groups={ALL_GROUPS} bare />
      </section>
    </div>
  )
}
