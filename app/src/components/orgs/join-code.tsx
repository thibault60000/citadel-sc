'use client'
// join with an officer's invite, pasted as the whole link or the code alone
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useHref, useT } from '@/i18n/client'
import { Field, helpId } from './form-kit'

// 8 letters and digits, alone or at the end of the link
export function inviteCode(s: string): string | null {
  const v = s.trim()
  const m = v.match(/\/orgs\/join\/([A-Za-z0-9]{6,12})/) ?? v.match(/^([A-Za-z0-9]{6,12})$/)
  return m ? m[1].toUpperCase() : null
}

export function JoinCode() {
  const t = useT()
  const href = useHref()
  const router = useRouter()
  const [v, setV] = useState('')
  const [tried, setTried] = useState(false)
  const code = inviteCode(v)
  return (
    <form
      className="org-join-code"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        setTried(true)
        if (code) router.push(href(`/orgs/join/${code}`))
      }}
    >
      <Field
        id="join-code"
        label={t('Lien ou code d’invitation')}
        error={tried && v.trim() && !code ? t('Ce n’est ni un lien d’invitation ni un code (8 lettres et chiffres).') : null}
        hint={t('Colle le lien reçu sur Discord, ou juste son code.')}
      >
        <input
          id="join-code"
          className="org-input org-mono"
          value={v}
          onChange={(e) => setV(e.target.value)}
          placeholder="https://www.citadelsc.com/orgs/join/AB12CD34"
          autoComplete="off"
          spellCheck={false}
          aria-describedby={helpId('join-code')}
        />
      </Field>
      <button className="btn" type="submit" disabled={!v.trim()}>
        {t('Ouvrir l’invitation')}
      </button>
    </form>
  )
}
