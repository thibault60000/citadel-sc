'use client'
// the organisation's own space over the site, like the games: sections (a column when wide, a strip on a phone)
// with shortcuts for what the rank allows, the org switcher, and the banner (full on the overview, slim elsewhere)
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useT } from '@/i18n/client'
import { stripLang } from '@/i18n/config'
import Link from '@/components/link'
import { Icon, type IconName } from '@/components/icon'

const useHere = () => stripLang(usePathname() ?? '')

export function OrgNav({
  slug,
  settings,
  counts,
  shortcuts,
}: {
  slug: string
  settings: boolean
  counts: { events: number; requests: number; members: number }
  shortcuts: { event: boolean; request: boolean; invite: boolean }
}) {
  const t = useT()
  const path = useHere()
  const base = `/orgs/${slug}`
  const tabs: { href: string; label: string; icon: IconName; n?: number }[] = [
    { href: base, label: t('Aperçu'), icon: 'i-home' },
    { href: `${base}/fleet`, label: t('Flotte et plans'), icon: 'i-ship' },
    { href: `${base}/events`, label: t('Événements'), icon: 'i-event', n: counts.events },
    { href: `${base}/requests`, label: t('Demandes'), icon: 'i-box', n: counts.requests },
    { href: `${base}/members`, label: t('Membres et rangs'), icon: 'i-user', n: counts.members },
    ...(settings ? [{ href: `${base}/settings`, label: t('Réglages'), icon: 'i-wrench' as IconName }] : []),
  ]
  const quick = [
    shortcuts.event ? { href: `${base}/events/new`, label: t('Nouvel événement'), icon: 'i-event' as IconName } : null,
    shortcuts.request ? { href: `${base}/requests?new=1#new`, label: t('Nouvelle demande'), icon: 'i-box' as IconName } : null,
    shortcuts.invite ? { href: `${base}/members#invite`, label: t('Inviter un joueur'), icon: 'i-link' as IconName } : null,
  ].filter((x) => x !== null)
  const nav = useRef<HTMLElement>(null)
  // on a phone the strip scrolls the current section into view
  useEffect(() => {
    nav.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [path])
  return (
    <nav className="oa-nav" ref={nav} aria-label={t('Sections de l’organisation')}>
      <ul className="oa-tabs">
        {tabs.map((tab) => {
          const on = tab.href === base ? path === base : path.startsWith(tab.href)
          return (
            <li key={tab.href}>
              <Link href={tab.href} aria-current={on ? 'page' : undefined}>
                <Icon name={tab.icon} size={17} />
                <span>{tab.label}</span>
                {tab.n ? <span className="org-tab-n">{tab.n}</span> : null}
              </Link>
            </li>
          )
        })}
      </ul>
      {quick.length ? (
        <div className="oa-quick">
          <p className="org-label">{t('Raccourcis')}</p>
          {quick.map((q) => (
            <Link key={q.href} href={q.href}>
              <span aria-hidden="true">+</span> {q.label}
            </Link>
          ))}
        </div>
      ) : null}
    </nav>
  )
}

interface SwitchOrg {
  slug: string
  name: string
  tag: string
  logo: string | null
  rank: string
}

const Logo = ({ o }: { o: Pick<SwitchOrg, 'logo' | 'tag'> }) => (
  <span className="org-logo org-logo--s">{o.logo ? <img src={o.logo} alt="" /> : <span className="org-logo-tag">{o.tag.slice(0, 4)}</span>}</span>
)

export function OrgSwitcher({ current, orgs }: { current: SwitchOrg; orgs: SwitchOrg[] }) {
  const t = useT()
  const path = useHere()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => setOpen(false), [path])
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  const others = orgs.filter((o) => o.slug !== current.slug)
  return (
    <div className="oa-switch" ref={box}>
      <button type="button" className="oa-switch-btn" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((x) => !x)}>
        <Logo o={current} />
        <span className="oa-switch-name">
          <small className="org-mono">[{current.tag}]</small>
          <b>{current.name}</b>
        </span>
        <Icon name="i-chevron" size={14} />
      </button>
      {open ? (
        <div className="oa-switch-menu">
          {others.length ? (
            <>
              <p className="org-label">{t('Mes autres organisations')}</p>
              {others.map((o) => (
                <Link key={o.slug} href={`/orgs/${o.slug}`} className="oa-switch-item">
                  <Logo o={o} />
                  <span>
                    <b>{o.name}</b>
                    <small>
                      [{o.tag}] · {o.rank}
                    </small>
                  </span>
                </Link>
              ))}
            </>
          ) : null}
          <div className={others.length ? 'oa-switch-foot is-split' : 'oa-switch-foot'}>
            <Link href="/orgs" className="oa-switch-link">
              <Icon name="i-grid" size={14} /> {t('Toutes mes organisations')}
            </Link>
            <Link href="/orgs/new" className="oa-switch-link">
              <span aria-hidden="true">+</span> {t('Créer une organisation')}
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  )
}

// full on the overview, slim on the other sections
export function OrgHeroFrame({ slug, children }: { slug: string; children: ReactNode }) {
  const path = useHere()
  return <div className={path === `/orgs/${slug}` ? 'oa-hero' : 'oa-hero oa-hero--slim'}>{children}</div>
}
