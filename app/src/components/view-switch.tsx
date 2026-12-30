'use client'

import Link from '@/components/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect } from 'react'
import { useT } from '@/i18n/client'
import { TABLE_CHOICE } from '@/lib/static-lists'

// kept in the URL (?view=table) so a view can be shared, and remembered for the next visit
const KEY = 'lc-vue'
// compact tiles and the 3D table are remembered apart, so other listings keep their lines choice
const KEY_COMPACT = 'lc-vue-c'
type View = 'cards' | 'table' | 'compact' | '3d'

// the server reads it too (src/proxy.ts) to open the lines view at once
export function ViewSwitch({ compact = false, three = false }: { compact?: boolean; three?: boolean }) {
  return (
    // cards until the query string is read, so the switch keeps its space from the server render
    <Suspense fallback={<Links href={(v) => `?view=${v}`} view="cards" compact={compact} three={three} />}>
      <Switch compact={compact} three={three} />
    </Suspense>
  )
}

function Switch({ compact, three }: { compact: boolean; three: boolean }) {
  const path = usePathname()
  const params = useSearchParams()
  const router = useRouter()
  const asked = params.get('view')
  const view: View = asked === 'table' ? 'table' : asked === 'compact' && compact ? 'compact' : asked === '3d' && three ? '3d' : 'cards'
  const href = (v: View) => {
    const q = new URLSearchParams(params.toString())
    q.delete('page')
    // sort and length of the lines view
    q.delete('order')
    q.delete('n')
    q.set('view', v)
    return `${path}?${q}`
  }
  // phones only get cards (switch hidden, src/proxy.ts drops a shared link's view); a view left in the URL goes back
  // to cards, without touching the choice remembered for wider screens
  useEffect(() => {
    if (!narrow() || view === 'cards') return
    const q = new URLSearchParams(params.toString())
    for (const k of ['view', 'page', 'order', 'n']) q.delete(k)
    router.replace(q.size ? `${path}?${q}` : path, { scroll: false })
  }, [view, params, path, router])
  // no view in the URL, so apply the remembered one
  useEffect(() => {
    if (params.get('view') || narrow()) return
    try {
      // a choice saved before the cookie existed is passed on to the server too, then applied
      const kept = compact || three ? localStorage.getItem(KEY_COMPACT) : null
      if (kept === 'compact' && compact) {
        remember('compact', true)
        router.replace(href('compact'), { scroll: false })
      } else if (kept === '3d' && three) {
        remember('3d', true)
        router.replace(href('3d'), { scroll: false })
      } else if (TABLE_CHOICE.has(localStorage.getItem(KEY) ?? '')) {
        remember('table', compact || three)
        router.replace(href('table'), { scroll: false })
      }
    } catch {
      // storage blocked, so cards by default
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, [])
  return <Links href={href} view={view} compact={compact} three={three} />
}

// same width as the CSS hiding the switch
const narrow = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches

const remember = (v: View, offersCompact = false) => {
  try {
    const secure = location.protocol === 'https:' ? '; secure' : ''
    const set = (key: string, on: boolean, value: string) => {
      document.cookie = `${key}=${on ? value : ''}; path=/; max-age=${on ? 60 * 60 * 24 * 365 : 0}; samesite=lax${secure}`
      if (on) localStorage.setItem(key, value)
      else localStorage.removeItem(key)
    }
    // compact and 3D have their own key; cards and lines share one, so picking tiles does not reset other listings
    const small = v === 'compact' || v === '3d'
    if (offersCompact || small) set(KEY_COMPACT, small, v)
    if (!small) set(KEY, v === 'table', 'table')
  } catch {
    // storage blocked, the URL still carries the choice
  }
}

function Links({ href, view, compact, three }: { href: (v: View) => string; view: View; compact: boolean; three: boolean }) {
  const t = useT()
  const lines = view === 'table'
  return (
    <span className="vs vs-view" role="group" aria-label={t('Affichage')}>
      <Link
        href={href('cards')}
        className={view === 'cards' ? 'is-on' : ''}
        onClick={() => remember('cards', compact || three)}
        scroll={false}
        aria-current={view === 'cards' ? 'true' : undefined}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
          <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
          <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
          <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
        </svg>
        {t('Cartes')}
      </Link>
      <Link
        href={href('table')}
        className={lines ? 'is-on' : ''}
        onClick={() => remember('table', compact || three)}
        scroll={false}
        aria-current={lines ? 'true' : undefined}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
        </svg>
        {t('Lignes')}
      </Link>
      {compact ? (
        <Link
          href={href('compact')}
          className={view === 'compact' ? 'is-on' : ''}
          onClick={() => remember('compact', true)}
          scroll={false}
          aria-current={view === 'compact' ? 'true' : undefined}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <rect x="3" y="3" width="5" height="5" rx="1" />
            <rect x="9.5" y="3" width="5" height="5" rx="1" />
            <rect x="16" y="3" width="5" height="5" rx="1" />
            <rect x="3" y="9.5" width="5" height="5" rx="1" />
            <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
            <rect x="16" y="9.5" width="5" height="5" rx="1" />
            <rect x="3" y="16" width="5" height="5" rx="1" />
            <rect x="9.5" y="16" width="5" height="5" rx="1" />
            <rect x="16" y="16" width="5" height="5" rx="1" />
          </svg>
          {t('Compact')}
        </Link>
      ) : null}
      {three ? (
        <Link
          href={href('3d')}
          className={view === '3d' ? 'is-on' : ''}
          onClick={() => remember('3d', true)}
          scroll={false}
          aria-current={view === '3d' ? 'true' : undefined}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
            <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
          </svg>
          {t('3D')}
        </Link>
      ) : null}
    </span>
  )
}
