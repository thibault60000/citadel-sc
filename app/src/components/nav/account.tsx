'use client'

import { useEffect, useState } from 'react'
import { accountName, useAccountOn } from '@/lib/account/sync'
import { useT } from '@/i18n/client'
import { Icon } from '../icon'

interface Account {
  // only with accounts on, once this browser was asked
  shown: boolean
  on: boolean
  name: string
  title: string
}

export function useAccount(): Account {
  const t = useT()
  const on = useAccountOn()
  const [name, setName] = useState('')
  useEffect(() => setName(accountName()), [on])
  return {
    shown: Boolean(process.env.NEXT_PUBLIC_ACCOUNTS) && on !== null,
    on: Boolean(on),
    name,
    title: on ? name || t('Mon compte') : t('Se connecter'),
  }
}

// the player's initial once signed in
export function AccountPic({ account, size }: { account: Account; size: number }) {
  return account.on ? (
    <span className="nv-pic" aria-hidden="true">
      {(account.name || '?').slice(0, 1).toUpperCase()}
    </span>
  ) : (
    <Icon name="i-user" size={size} />
  )
}
