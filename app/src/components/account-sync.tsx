'use client'

import { useEffect } from 'react'
import { startSync } from '@/lib/account/sync'

// does nothing (no request) for a visitor who never signed in
export function AccountSync() {
  useEffect(() => {
    let stop = startSync()
    // the account page just signed the player in, so start now
    const restart = () => {
      stop()
      stop = startSync()
    }
    window.addEventListener('citadelle:account', restart)
    return () => {
      window.removeEventListener('citadelle:account', restart)
      stop()
    }
  }, [])
  return null
}
