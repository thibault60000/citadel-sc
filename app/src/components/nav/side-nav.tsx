'use client'

import Link from '@/components/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react'
import { APP_SECTOR, APPS, SECTORS, type PlacedApp } from '@/lib/apps'
import { DOCK_MEDIA, onDock, PHONE_MEDIA, readDock, writeDock } from '@/lib/nav-dock'
import { applyWide, TIGHT_MEDIA } from '@/lib/wide'
import { siteName } from '@/i18n/config'
import { useHref, useLang, useT } from '@/i18n/client'
import { openBugReport, UI } from '../bug-ui'
import { Icon, type IconName } from '../icon'
import { AccountPic, useAccount } from './account'
import { Mine } from './mine'
import { OPEN_PAGES } from './open'
import { PageGroups } from './page-groups'
import { PageRow, toneVar } from './page-row'

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

const ME = 'me'
const ALL = 'all'
const wideDock = () => window.matchMedia(DOCK_MEDIA).matches

// the rail and its panel. The panel is docked on a large screen (folded or not, lib/nav-dock.ts) and flies over the
// page below that: both states are drawn by the stylesheet, so the server's page is already right
export function SideNav({ path, current }: { path: string; current: PlacedApp | undefined }) {
  const t = useT()
  const lang = useLang()
  const href = useHref()
  const router = useRouter()
  const account = useAccount()
  const [sel, setSel] = useState(current?.sector.id ?? ME)
  const [fly, setFly] = useState(false)
  const [q, setQ] = useState('')
  const docked = useSyncExternalStore(onDock, readDock, () => true)
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  // a page opened from « À moi » leaves the panel there; any other move shows the page's category
  const fromMine = useRef(false)

  useEffect(() => {
    setFly(false)
    setQ('')
    if (!fromMine.current) setSel(current?.sector.id ?? ME)
    fromMine.current = false
  }, [path, current])

  // the extended display gives way to the docked panel on the screens between the two (lib/wide.ts)
  useEffect(() => {
    const mq = window.matchMedia(TIGHT_MEDIA)
    const sync = () => applyWide()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const show = (id: string) => {
    setSel(id)
    setQ('')
    if (wideDock()) writeDock(true)
    else setFly(true)
  }
  const isOpen = () => (wideDock() ? readDock() : fly)
  const hide = (by: 'button' | 'page' = 'button') => {
    if (wideDock()) writeDock(false, by)
    else setFly(false)
  }

  // the category asked for by a page (the home, the header, the 404), M to fold and unfold, Escape to close
  useEffect(() => {
    const onOpen = (e: Event) => {
      if (window.matchMedia(PHONE_MEDIA).matches) return
      const sector = (e as CustomEvent<{ sector?: string } | null>).detail?.sector
      show(sector ?? ALL)
      requestAnimationFrame(() => (sector ? root.current?.querySelector<HTMLElement>('.nv-list a') : input.current)?.focus({ preventScroll: true }))
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return setFly(false)
      const el = e.target as HTMLElement | null
      if (e.ctrlKey || e.metaKey || e.altKey || (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))) return
      if (e.key.toLowerCase() !== 'm' || window.matchMedia(PHONE_MEDIA).matches) return
      e.preventDefault()
      if (isOpen()) hide()
      else show(sel)
    }
    const away = (e: PointerEvent) => {
      if (fly && !root.current?.contains(e.target as Node)) setFly(false)
    }
    window.addEventListener(OPEN_PAGES, onOpen)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', away)
    return () => {
      window.removeEventListener(OPEN_PAGES, onOpen)
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', away)
    }
  })

  // every word must match the name, line or category, in French or the page's language
  const words = plain(q).split(/\s+/).filter(Boolean)
  const found = words.length
    ? APPS.filter((a) => {
        const text = plain(`${a.label} ${a.hint} ${a.sector.label} ${t(a.label)} ${t(a.hint)} ${t(a.sector.label)}`)
        return words.every((w) => text.includes(w))
      })
    : []
  // a page named so before one that only mentions it
  const named = (a: PlacedApp) => words.every((w) => plain(t(a.label)).includes(w))
  found.sort((a, b) => Number(named(b)) - Number(named(a)))
  // a page picked closes the panel, docked or not, even the page already on screen; one opened in another tab leaves it
  const go = (e?: MouseEvent) => {
    if (e && (e.ctrlKey || e.metaKey || e.shiftKey)) return
    if (isOpen()) hide('page')
    setQ('')
  }
  const siteSearch = () => {
    setFly(false)
    window.dispatchEvent(new CustomEvent('open-search', { detail: q }))
  }

  const sector = [...SECTORS, APP_SECTOR].find((s) => s.id === sel)
  const title = words.length ? t('Toutes les pages') : sel === ME ? t('À moi') : sector ? t(sector.label) : t('Toutes les pages')
  const here = current?.href

  const tab = (id: string, icon: IconName, label: string, tone: string, foot = false) => (
    <button
      key={id}
      type="button"
      className={`rail-tab${foot ? ' is-foot' : ''}${sel === id ? ' is-on' : ''}${current?.sector.id === id ? ' is-here' : ''}`}
      style={toneVar(tone)}
      aria-expanded={sel === id && (docked || fly)}
      aria-controls="nav-panel"
      onClick={() => (sel === id && isOpen() ? hide() : show(id))}
    >
      <span className="rail-ico">
        <Icon name={icon} size={foot ? 17 : 21} />
      </span>
      <span className="rail-name">{t(label)}</span>
    </button>
  )

  return (
    <div className={`sn${fly ? ' is-fly' : ''}`} ref={root}>
      <nav className="rail" aria-label={t('Catégories')}>
        <Link className="rail-brand" href="/" aria-label={t('{site}, accueil', { site: siteName(lang) })}>
          <Icon name="i-logo" size={30} />
        </Link>
        <div className="rail-list">
          {tab(ME, 'i-star', 'À moi', 'ink')}
          {SECTORS.map((s) => tab(s.id, s.icon, s.label, s.tone))}
        </div>
        <div className="rail-foot">
          {tab(APP_SECTOR.id, APP_SECTOR.icon, APP_SECTOR.label, APP_SECTOR.tone, true)}
          <button type="button" className="rail-tab is-foot rail-help" onClick={() => window.dispatchEvent(new Event('open-guide'))} title={t('Guide du site')}>
            <span className="rail-ico">
              <Icon name="i-help" size={17} />
            </span>
            <span className="rail-name">{t('Aide')}</span>
          </button>
          {account.shown ? (
            <Link href="/account" className={`rail-tab is-foot${path.startsWith('/account') ? ' is-here' : ''}`} title={account.title}>
              <span className="rail-ico">
                <AccountPic account={account} size={17} />
              </span>
              <span className="rail-name">{t('Compte')}</span>
            </Link>
          ) : null}
          <button type="button" className="rail-tab is-foot rail-bug" onClick={openBugReport} title={t('Signaler un bug ou donner un avis')} {...{ [UI]: '' }}>
            <span className="rail-ico">
              <Icon name="i-alert" size={17} />
            </span>
            <span className="rail-name">{t('Bug, avis')}</span>
          </button>
        </div>
      </nav>

      <nav className="np" id="nav-panel" aria-label={title} style={toneVar(sector?.tone ?? 'ink')}>
        <header className="np-head">
          <h2>{title}</h2>
          <button type="button" onClick={() => hide()} aria-label={t('Replier le panneau')} title={`${t('Replier le panneau')} (M)`}>
            <Icon name="i-chevron" size={16} />
          </button>
        </header>
        <label className="np-find">
          <Icon name="i-filter" size={15} />
          <input
            ref={input}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !q.trim()) return
              if (!found[0]) return siteSearch()
              router.push(href(found[0].href))
              go()
            }}
            placeholder={t('Filtrer toutes les pages')}
            aria-label={t('Filtrer toutes les pages')}
          />
        </label>
        <div className="nv-list">
          {words.length ? (
            found.length ? (
              found.map((a) => <PageRow key={a.href} app={a} tone={a.sector.tone} here={here === a.href} onGo={go} />)
            ) : (
              <div className="nv-none">
                <p>{t('Aucune page ne s’appelle « {q} ».', { q: q.trim() })}</p>
                <button type="button" onClick={siteSearch}>
                  <Icon name="i-search" size={15} />
                  {t('Chercher « {q} » dans tout le site', { q: q.trim() })}
                </button>
              </div>
            )
          ) : sel === ME ? (
            <Mine
              here={here}
              onGo={(e) => {
                fromMine.current = true
                go(e)
              }}
            />
          ) : sector ? (
            <PageGroups sector={sector} here={here} onGo={go} />
          ) : (
            SECTORS.map((s) => (
              <section key={s.id} className="nv-cat" style={toneVar(s.tone)}>
                <h3>
                  <Icon name={s.icon} size={16} />
                  {t(s.label)}
                </h3>
                {s.groups.flatMap((g) => g.apps.map((a) => <PageRow key={a.href} app={a} tone={s.tone} here={here === a.href} onGo={go} />))}
              </section>
            ))
          )}
        </div>
      </nav>
    </div>
  )
}
