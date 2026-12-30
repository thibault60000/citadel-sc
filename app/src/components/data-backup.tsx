'use client'

import { useRef, useState } from 'react'
import { AccountCue } from './account-cue'
import { Icon } from './icon'
import { useT } from '@/i18n/client'
import { collect, isEmpty, restore, type BackupGroup } from '@/lib/backup'
import '@/styles/data-backup.css'

const MAX_FILE = 2_000_000

// with accounts on, a discreet sign-in (the file only on the account page); otherwise file export and import
export function DataBackup({ groups, what, bare }: { groups: BackupGroup[]; what?: string; bare?: boolean }) {
  return process.env.NEXT_PUBLIC_ACCOUNTS ? <AccountCue groups={groups} what={what} bare={bare} /> : <FileBackup groups={groups} what={what} bare={bare} />
}

// export and import of browser data for the page's groups (all of them in the footer)
// `what` sums up what the page keeps; `bare` shows only the buttons and their message
export function FileBackup({ groups, what, bare }: { groups: BackupGroup[]; what?: string; bare?: boolean }) {
  const t = useT()
  const pick = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null)

  const out = () => {
    const file = collect(groups)
    if (isEmpty(file)) return setMsg({ text: t('Rien à enregistrer pour l’instant.') })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' }))
    link.download = `la-citadelle-${groups.length === 1 ? groups[0] : 'donnees'}-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(link.href)
    setMsg({ text: t('Fichier enregistré.') })
  }

  const back = async (f: File | undefined) => {
    if (!f) return
    let n: number | null = null
    try {
      if (f.size <= MAX_FILE) n = restore(JSON.parse(await f.text()), groups)
    } catch {
      // not json
    }
    if (pick.current) pick.current.value = ''
    if (!n) return setMsg({ text: t('Fichier non reconnu : il faut un fichier exporté depuis La Citadelle.'), bad: true })
    setMsg({ text: t('Importé : {n} éléments. La page se recharge…', { n }) })
    setTimeout(() => location.reload(), 900)
  }

  return (
    <div className={`dbk${bare ? ' dbk--bare' : ''}`}>
      {bare ? null : (
        <p className="dbk-text">
          <b>{t('Sauvegarde')}</b>{' '}
          {what
            ? t('Enregistré dans ce navigateur seulement : {what}. Exporte un fichier pour le garder ou le retrouver sur un autre appareil.', { what })
            : t('Enregistré dans ce navigateur seulement. Exporte un fichier pour le garder ou le retrouver sur un autre appareil.')}
        </p>
      )}
      <span className="dbk-act">
        <button type="button" className="btn btn--ghost dbk-btn" onClick={out}>
          <Icon name="i-download" size={14} /> {t('Exporter')}
        </button>
        <button type="button" className="btn btn--ghost dbk-btn" onClick={() => pick.current?.click()}>
          <Icon name="i-arrow-up" size={14} /> {t('Importer')}
        </button>
        <input ref={pick} type="file" accept="application/json,.json" hidden onChange={(e) => void back(e.target.files?.[0])} />
      </span>
      {msg ? (
        <p className={`dbk-msg${msg.bad ? ' is-bad' : ''}`} role="status">
          {msg.text}
        </p>
      ) : null}
    </div>
  )
}
