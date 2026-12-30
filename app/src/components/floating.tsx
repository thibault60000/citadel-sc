'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useT } from '@/i18n/client'
import { Icon, type IconName } from './icon'

// floating buttons at the bottom right (comparator, cart), one panel open at a time

let openId: string | null = null
const listeners = new Set<() => void>()

export function setFab(id: string | null) {
  openId = id
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const useFabOpen = (id: string) =>
  useSyncExternalStore(
    subscribe,
    () => openId === id,
    () => false,
  )

function useBump(count: number) {
  const [bump, setBump] = useState(false)
  const last = useRef(count)
  useEffect(() => {
    if (count > last.current) {
      setBump(true)
      const timer = setTimeout(() => setBump(false), 650)
      last.current = count
      return () => clearTimeout(timer)
    }
    last.current = count
  }, [count])
  return bump
}

export function Fab({
  id,
  tone,
  icon,
  count,
  label,
  value,
  title,
  name,
  children,
}: {
  id: string
  tone: 'cyan' | 'violet' | 'amber'
  icon: IconName
  // nothing shown at 0
  count: number
  // two lines beside the icon, only when not empty
  label?: string
  value?: ReactNode
  // tooltip and accessible name
  title: string
  // the panel's name
  name: string
  children: ReactNode
}) {
  const t = useT()
  const open = useFabOpen(id)
  const path = usePathname()
  const bump = useBump(count)
  const slot = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  // close on navigation
  useEffect(() => {
    setFab(null)
  }, [path])

  // close on an outside click or Escape
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => {
      if (!slot.current?.contains(e.target as Node)) setFab(null)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setFab(null)
      button.current?.focus()
    }
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('keydown', key)
    }
  }, [open])

  return (
    <div ref={slot} className="fab-slot">
      <button
        ref={button}
        type="button"
        className={`fab fab--${tone}${count ? '' : ' is-empty'}${bump ? ' is-bump' : ''}${open ? ' is-open' : ''}`}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        aria-label={title}
        title={title}
        onClick={() => setFab(open ? null : id)}
      >
        <span className="fab-icon">
          <Icon name={icon} size={20} />
          {count ? <b>{count}</b> : null}
        </span>
        {label ? (
          <span className="fab-text">
            <span>{label}</span>
            <strong>{count ? value : t('vide')}</strong>
          </span>
        ) : null}
      </button>
      {open ? (
        <div id={`${id}-panel`} className={`fab-panel fab-panel--${tone}`} role="dialog" aria-label={name}>
          {children}
        </div>
      ) : null}
    </div>
  )
}

export function FabHead({ icon, title, sub, onBack }: { icon: IconName; title: ReactNode; sub?: ReactNode; onBack?: () => void }) {
  const t = useT()
  return (
    <div className="fab-head">
      {onBack ? (
        <button type="button" className="fab-back" onClick={onBack} aria-label={t('Retour')} title={t('Retour')}>
          <Icon name="i-chevron" size={16} />
        </button>
      ) : (
        <span className="fab-head-icon">
          <Icon name={icon} size={17} />
        </span>
      )}
      <div className="fab-head-text">
        <b>{title}</b>
        {sub ? <span>{sub}</span> : null}
      </div>
      <button type="button" className="fab-close" onClick={() => setFab(null)} aria-label={t('Fermer')} title={t('Fermer')}>
        ×
      </button>
    </div>
  )
}

// destructive action confirmed inline: "Vider le panier ?" Oui / Annuler
export function InlineConfirm({
  label,
  question,
  yes,
  onConfirm,
  hint,
}: {
  label: string
  question: string
  yes: string
  onConfirm: () => void
  // name when only the icon shows
  hint?: string
}) {
  const t = useT()
  const [ask, setAsk] = useState(false)
  if (!ask)
    return (
      <button type="button" className="confirm-ask" onClick={() => setAsk(true)} aria-label={hint} title={hint}>
        <Icon name="i-trash" size={14} />
        {label}
      </button>
    )
  return (
    <span className="confirm" role="group" aria-label={question}>
      <span className="confirm-q">{question}</span>
      <button
        type="button"
        className="confirm-yes"
        autoFocus
        onClick={() => {
          setAsk(false)
          onConfirm()
        }}
      >
        {yes}
      </button>
      <button type="button" className="confirm-no" onClick={() => setAsk(false)}>
        {t('Annuler')}
      </button>
    </span>
  )
}
