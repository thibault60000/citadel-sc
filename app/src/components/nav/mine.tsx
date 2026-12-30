'use client'

import Link from '@/components/link'
import { useEffect, useState, type MouseEvent } from 'react'
import { stripLang } from '@/i18n/config'
import { usePathname } from 'next/navigation'
import { DASH_PATH, readDashCookie } from '@/lib/dashboard/model'
import { useT } from '@/i18n/client'
import { useAdminShortcuts } from '../admin-shortcuts'
import { Icon, type IconName } from '../icon'
import { FavOrder } from './fav-order'
import { PageRow } from './page-row'
import { byHref, usePins, useRecent, type PlacedApp } from './pins'

// « À moi »: what the player owns or keeps, whatever its category
const TOOLS: { href: string; label: string; icon: IconName }[] = [
  { href: '/fleet', label: 'Ma flotte', icon: 'i-key' },
  { href: '/cart', label: 'Panier', icon: 'i-cart' },
  { href: '/wikelo/inventory', label: 'Inventaire Wikelo', icon: 'i-box' },
  { href: '/crafting?plans=mine', label: 'Mes plans', icon: 'i-bookmark' },
]

export function Mine({ here, onGo }: { here: string | undefined; onGo?: (e: MouseEvent) => void }) {
  const t = useT()
  const path = stripLang(usePathname() ?? '/')
  const pins = usePins()
  const recent = useRecent()
  const admin = useAdminShortcuts()
  const [ordering, setOrdering] = useState(false)
  const [built, setBuilt] = useState(false)
  useEffect(() => setBuilt(readDashCookie().length > 0), [])
  const favs = pins.map(byHref).filter((a): a is PlacedApp => !!a)
  const seen = recent
    .map(byHref)
    .filter((a): a is PlacedApp => !!a && a.href !== here)
    .slice(0, 4)
  const tool = (href: string, label: string, icon: IconName) => (
    <div key={href} className={`nv-row is-line${path === href ? ' is-here' : ''}`}>
      <Link href={href} aria-current={path === href ? 'page' : undefined} onClick={onGo}>
        <Icon name={icon} size={18} />
        <span className="nv-text">
          <b>{label}</b>
        </span>
      </Link>
    </div>
  )
  return (
    <>
      <section className="nv-group">
        <h3>{t('Mes outils')}</h3>
        {tool(DASH_PATH, built ? t('Mon tableau de bord') : t('Créer mon tableau de bord'), 'i-grid')}
        {TOOLS.map((x) => tool(x.href, t(x.label), x.icon))}
      </section>
      <section className="nv-group">
        <h3>
          {t('Favoris')}
          {favs.length > 1 ? (
            <button type="button" className="nv-order" aria-pressed={ordering} onClick={() => setOrdering((o) => !o)}>
              {ordering ? t('Terminé') : t('Ordre')}
            </button>
          ) : null}
        </h3>
        {ordering && favs.length > 1 ? (
          <FavOrder favs={favs} />
        ) : (
          favs.map((a) => <PageRow key={a.href} app={a} tone={a.sector.tone} here={here === a.href} onGo={onGo} />)
        )}
        {favs.length ? null : <p className="nv-note">{t('Touche l’étoile d’une page pour la garder ici.')}</p>}
      </section>
      {seen.length ? (
        <section className="nv-group">
          <h3>{t('Récents')}</h3>
          {seen.map((a) => (
            <PageRow key={a.href} app={a} tone={a.sector.tone} here={false} onGo={onGo} />
          ))}
        </section>
      ) : null}
      {/* private pages, only for accounts with the role: plain links, as they are in French only */}
      {admin ? (
        <section className="nv-group">
          <h3>{admin.label}</h3>
          {admin.pages.map((p) => (
            <div key={p.href} className={`nv-row is-line${path === p.href ? ' is-here' : ''}`}>
              <a href={p.href} aria-current={path === p.href ? 'page' : undefined}>
                <Icon name={p.icon} size={18} />
                <span className="nv-text">
                  <b>{p.title}</b>
                </span>
              </a>
            </div>
          ))}
        </section>
      ) : null}
    </>
  )
}
