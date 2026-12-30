'use client'

import Link from '@/components/link'
import { useEffect, useRef, useState } from 'react'
import { encodeShare, SHARE_MAX, SHARE_PATH, type SharedFleet } from '@/lib/fleet/share'
import { addShips, fleetStore, type FleetShip } from '@/lib/fleet/store'
import { Icon } from './icon'
import { useT } from '@/i18n/client'
import { nb, plural } from '@/lib/ui'
import '@/styles/fleet-share.css'

// the share link carries the whole fleet; the owner's name is remembered here
const OWNER_KEY = 'citadelle.fleet.owner'
const readOwner = () => {
  try {
    return localStorage.getItem(OWNER_KEY) ?? ''
  } catch {
    return ''
  }
}

export function ShareFleet({ ships }: { ships: FleetShip[] }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [owner, setOwner] = useState('')
  const [copied, setCopied] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => setOwner(readOwner()), [])
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', out)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', out)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  const url = open ? `${window.location.origin}${SHARE_PATH}?d=${encodeShare(fleetStore.get(), owner)}` : ''
  const name = (o: string) => {
    setOwner(o)
    setCopied(false)
    try {
      localStorage.setItem(OWNER_KEY, o)
    } catch {
      // private mode: the name holds as long as the page
    }
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      // no clipboard: the link stays selectable in its field
    }
  }
  const send = async () => {
    try {
      await navigator.share({ title: owner.trim() ? t('La flotte de {owner}', { owner: owner.trim() }) : t('Ma flotte Star Citizen'), url })
    } catch {
      // share sheet closed
    }
  }
  const built = ships.filter((s) => s.build).length

  return (
    <div className="fsh" ref={box}>
      <button type="button" className="btn fsh-open" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon name="i-share" size={15} /> {t('Partager')}
      </button>
      {open ? (
        <div className="panel fsh-pop" role="dialog" aria-label={t('Partager ma flotte')}>
          <p className="fsh-title">{t('Partager ma flotte')}</p>
          <p className="muted fsh-sub">
            {t('Un lien avec tes {ships}', { ships: nb(Math.min(ships.length, SHARE_MAX), 'vaisseau', 'vaisseaux') })}
            {built ? t(', dont {n} {configured}', { n: built, configured: plural(built, 'configuré', 'configurés') }) : ''}
            {t(', tel qu’ils sont maintenant. Rien n’est envoyé sur un serveur.')}
          </p>
          <label className="fsh-field">
            <span>{t('Signé par')}</span>
            <input value={owner} maxLength={32} placeholder={t('Ton pseudo (facultatif)')} onChange={(e) => name(e.target.value)} />
          </label>
          <input className="fsh-url" value={url} readOnly aria-label={t('Lien de ta flotte')} onFocus={(e) => e.target.select()} />
          <div className="fsh-actions">
            <button type="button" className="btn" onClick={copy}>
              <Icon name={copied ? 'i-check' : 'i-bookmark'} size={14} /> {copied ? t('Lien copié') : t('Copier le lien')}
            </button>
            {typeof navigator !== 'undefined' && 'share' in navigator ? (
              <button type="button" className="btn btn--ghost" onClick={send}>
                <Icon name="i-share" size={14} /> {t('Envoyer…')}
              </button>
            ) : null}
            <a href={url} target="_blank" rel="noopener" className="btn btn--ghost">
              <Icon name="i-eye" size={14} /> {t('Aperçu')}
            </a>
          </div>
        </div>
      ) : null}
    </div>
  )
}

// on the shared page, copies those ships into this browser's fleet once
export function ImportShared({ ships }: { ships: SharedFleet['ships'] }) {
  const t = useT()
  const [done, setDone] = useState(false)
  if (done)
    return (
      <Link href="/fleet" className="btn">
        <Icon name="i-check" size={15} /> {t('Ajoutés · voir ma flotte')}
      </Link>
    )
  return (
    <button
      type="button"
      className="btn"
      onClick={() => {
        addShips(ships)
        setDone(true)
      }}
    >
      <Icon name="i-download" size={15} /> {t('Ajouter à ma flotte')}
    </button>
  )
}
