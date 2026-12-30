'use client'

import { useEffect, useState } from 'react'
import { FLAG } from '@/lib/account/sync'
import type { IconName } from './icon'

type Shortcuts = { label: string; pages: { href: string; icon: IconName; title: string; text: string }[] }

// asked once per tab, and only by a browser signed in to an account
const SEEN = 'lc-admin-shortcuts'

function read(): Shortcuts | null {
  try {
    return JSON.parse(sessionStorage.getItem(SEEN) ?? 'null')
  } catch {
    return null
  }
}

// one request for the bars drawn at once (the header and its fallback)
let asking: Promise<Shortcuts | null> | null = null
const ask = () =>
  (asking ??= fetch('/api/account/admin')
    .then((r) => (r.ok ? (r.json() as Promise<Shortcuts>) : null))
    .then((found) => {
      if (found) {
        try {
          sessionStorage.setItem(SEEN, JSON.stringify(found))
        } catch {
          // private mode: ask again on the next page
        }
      }
      return found
    })
    .catch(() => null) // no answer: no shortcuts
    .finally(() => {
      asking = null
    }))

// private pages for accounts with the role, as a launcher sector (components/nav/)
// pages are prerendered for everybody, so the browser asks; words and addresses come from lib/account/admin-pages.ts
export function useAdminShortcuts(): Shortcuts | null {
  const [shortcuts, setShortcuts] = useState<Shortcuts | null>(null)
  useEffect(() => {
    let on = true
    try {
      if (!localStorage.getItem(FLAG)) return
    } catch {
      return
    }
    const known = read()
    if (known) return setShortcuts(known)
    void ask().then((found) => {
      if (found && on) setShortcuts(found)
    })
    return () => {
      on = false
    }
  }, [])
  return shortcuts?.pages.length ? shortcuts : null
}
