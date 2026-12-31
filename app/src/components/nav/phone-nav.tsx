'use client'

import Link from '@/components/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { SECTORS, type PlacedApp } from '@/lib/apps'
import { PHONE_MEDIA } from '@/lib/nav-dock'
import { useT } from '@/i18n/client'
import { openBugReport } from '../bug-ui'
import { DrawerGames } from '../game-links'
import { Icon, type IconName } from '../icon'
import { LangSwitch } from '../lang-switch'
import { AccountPic, useAccount } from './account'
import { Mine } from './mine'
import { OPEN_PAGES } from './open'
import { PageGroups } from './page-groups'
import { toneVar } from './page-row'

type View = 'menu' | 'me'

// a phone: Accueil, Menu, Chercher, À moi. « Menu » shows the nine categories and, just below, the pages of the one
// picked, so any page is three touches away
export function PhoneNav({ path, current }: { path: string; current: PlacedApp | undefined }) {
  const t = useT()
  const [view, setView] = useState<View | null>(null)
  const [sel, setSel] = useState(SECTORS[0].id)
  const close = useCallback(() => setView(null), [])

  const openMenu = useCallback((id: string | undefined) => {
    if (SECTORS.some((s) => s.id === id)) setSel(id!)
    // the desktop app has no tile: it lives in « À moi »
    setView(id === 'app' ? 'me' : 'menu')
  }, [])

  useEffect(close, [path, current, close])
  useEffect(() => {
    const onOpen = (e: Event) => {
      if (window.matchMedia(PHONE_MEDIA).matches) openMenu((e as CustomEvent<{ sector?: string } | null>).detail?.sector ?? current?.sector.id)
    }
    window.addEventListener(OPEN_PAGES, onOpen)
    return () => window.removeEventListener(OPEN_PAGES, onOpen)
  }, [current, openMenu])

  const tab = (icon: IconName, label: string, on: boolean, go: () => void, dialog = true) => (
    <button
      type="button"
      className={`mdock-btn${on ? ' is-on' : ''}`}
      aria-haspopup={dialog ? 'dialog' : undefined}
      aria-expanded={dialog ? on : undefined}
      onClick={go}
    >
      <Icon name={icon} size={21} />
      <span>{t(label)}</span>
    </button>
  )

  return (
    <>
      <nav className="mdock" aria-label={t('Navigation')}>
        <Link href="/" className={`mdock-btn${path === '/' && !view ? ' is-on' : ''}`} aria-current={path === '/' ? 'page' : undefined} onClick={close}>
          <Icon name="i-home" size={21} />
          <span>{t('Accueil')}</span>
        </Link>
        {tab('i-grid', 'Menu', view === 'menu', () => (view === 'menu' ? close() : openMenu(current?.sector.id === 'app' ? undefined : current?.sector.id)))}
        <button
          type="button"
          className="mdock-btn mdock-search"
          onClick={() => {
            close()
            window.dispatchEvent(new CustomEvent('open-search'))
          }}
        >
          <Icon name="i-search" size={21} />
          <span>{t('Chercher')}</span>
        </button>
        {tab('i-star', 'À moi', view === 'me', () => setView(view === 'me' ? null : 'me'))}
      </nav>
      {view ? <Sheet key={view} view={view} sel={sel} onPick={setSel} here={current?.href} onClose={close} /> : null}
    </>
  )
}

function Sheet({ view, sel, onPick, here, onClose }: { view: View; sel: string; onPick: (id: string) => void; here: string | undefined; onClose: () => void }) {
  const t = useT()
  const account = useAccount()
  const box = useRef<HTMLDivElement>(null)
  const title = view === 'menu' ? t('Menu') : t('À moi')
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const opener = document.activeElement as HTMLElement | null
    const el = box.current
    el?.focus({ preventScroll: true })
    // past the phone layout the sheet is hidden by the stylesheet: close it, or the page stays locked
    const phone = window.matchMedia(PHONE_MEDIA)
    const onWide = () => !phone.matches && onClose()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    phone.addEventListener('change', onWide)
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      phone.removeEventListener('change', onWide)
      document.removeEventListener('keydown', onKey)
      const at = document.activeElement
      if (opener?.isConnected && (!at || at === document.body || el?.contains(at))) opener.focus({ preventScroll: true })
    }
  }, [onClose])
  const sector = SECTORS.find((s) => s.id === sel) ?? SECTORS[0]
  return (
    <div className="pm" role="dialog" aria-label={title} tabIndex={-1} ref={box}>
      <header className="pm-head">
        <h2>{title}</h2>
        <button type="button" onClick={onClose} aria-label={t('Fermer')}>
          ×
        </button>
      </header>
      {view === 'menu' ? (
        <>
          <div className="pm-tiles">
            {SECTORS.map((s) => (
              <button key={s.id} type="button" className="pm-tile" style={toneVar(s.tone)} aria-pressed={s.id === sector.id} onClick={() => onPick(s.id)}>
                <Icon name={s.icon} size={23} />
                <span>{t(s.label)}</span>
              </button>
            ))}
          </div>
          <div className="pm-pages" style={toneVar(sector.tone)}>
            <h2>{t(sector.label)}</h2>
            <PageGroups sector={sector} here={here} onGo={onClose} />
          </div>
          {sector.id === 'communaute' ? null : (
            <div className="pm-games">
              <DrawerGames onClose={onClose} />
            </div>
          )}
        </>
      ) : (
        <>
          <Mine here={here} onGo={onClose} />
          <div className="pm-utils">
            {account.shown ? (
              <Link href="/account" onClick={onClose}>
                <AccountPic account={account} size={20} />
                <span>{account.on ? t('Mon compte') : t('Se connecter')}</span>
                <Icon name="i-chevron" size={14} />
              </Link>
            ) : null}
            <Link href="/companion" onClick={onClose}>
              <Icon name="i-download" size={20} />
              <span>{t('App de bureau')}</span>
              <Icon name="i-chevron" size={14} />
            </Link>
            <button
              type="button"
              onClick={() => {
                onClose()
                window.dispatchEvent(new Event('open-guide'))
              }}
            >
              <Icon name="i-help" size={20} />
              <span>{t('Guide du site')}</span>
              <Icon name="i-chevron" size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                onClose()
                openBugReport()
              }}
            >
              <Icon name="i-alert" size={20} />
              <span>{t('Bug ou avis ?')}</span>
              <Icon name="i-chevron" size={14} />
            </button>
            <div className="pm-lang">
              <Icon name="i-globe" size={20} />
              <span>{t('Langue')}</span>
              <LangSwitch variant="footer" />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
