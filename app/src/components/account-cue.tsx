'use client'

import { useState } from 'react'
import Link from '@/components/link'
import { useT } from '@/i18n/client'
import { stripLang } from '@/i18n/config'
import { track } from '@/lib/analytics/client'
import { pageType } from '@/lib/analytics/page'
import { SYNC_GROUPS, type BackupGroup } from '@/lib/backup'
import { startDiscordSignIn, useAccountOn, useSyncStatus } from '@/lib/account/sync'
import { DiscordButton } from './discord-button'
import { Icon } from './icon'
import '@/styles/data-backup.css'

// shown where the player saves something: a discreet sign-in, then a few quiet words once signed in
// nothing where the account keeps nothing (the cart, the comparison)
export function AccountCue({ groups, what, bare }: { groups: BackupGroup[]; what?: string; bare?: boolean }) {
  const t = useT()
  const on = useAccountOn()
  const sync = useSyncStatus()
  const [busy, setBusy] = useState(false)
  if (on === null || !groups.some((g) => SYNC_GROUPS.includes(g))) return null

  if (on)
    return (
      <div className={`dbk${bare ? ' dbk--bare' : ''}`}>
        <p className="dbk-text dbk-ok">
          <Icon name="i-check" size={14} />
          <span>{sync.state === 'error' ? t('synchronisation impossible, nouvel essai bientôt') : t('Gardé dans ton compte, sur tous tes appareils.')}</span>
          <Link href="/account" className="dbk-link">
            {t('Mon compte')}
          </Link>
        </p>
      </div>
    )
  const signIn = async () => {
    setBusy(true)
    track('discord_signin_started', { from: pageType(stripLang(location.pathname)) })
    if (!(await startDiscordSignIn(location.pathname + location.search))) setBusy(false)
  }
  return (
    <div className={`dbk${bare ? ' dbk--bare' : ''}`}>
      {bare ? null : (
        <p className="dbk-text">
          {what
            ? t('{what} : gardé dans ce navigateur. Connecte-toi pour le retrouver sur tous tes appareils.', { what })
            : t('Gardé dans ce navigateur. Connecte-toi pour le retrouver sur tous tes appareils.')}
        </p>
      )}
      <span className="dbk-act">
        <DiscordButton small onClick={() => void signIn()} busy={busy} />
      </span>
    </div>
  )
}
