'use client'
// the player's organisations from their account, for the dashboard block and the account page
// signed out, an invite to sign in; in none, the way to create or join one
import { useEffect, useState } from 'react'
import { useT } from '@/i18n/client'
import Link from '@/components/link'
import { nb } from '@/lib/ui'
import { Icon } from '../icon'
import { When } from './org-ui'
import '@/styles/my-orgs.css'

interface Glance {
  slug: string
  name: string
  tag: string
  logo: string | null
  rank: string
  members: number
  requests: number
  event: { id: string; title: string; at: string } | null
}

export function MyOrgs({ compact = false }: { compact?: boolean }) {
  const t = useT()
  const [data, setData] = useState<{ signedIn: boolean; orgs: Glance[] } | null | 'error'>(null)
  useEffect(() => {
    let live = true
    fetch('/api/orgs/mine', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => live && setData(d))
      .catch(() => live && setData('error'))
    return () => {
      live = false
    }
  }, [])
  if (data == null) return <p className="muted dash-empty-line">{t('Chargement…')}</p>
  if (data === 'error') return <p className="muted dash-empty-line">{t('Tes organisations ne répondent pas pour l’instant.')}</p>
  if (!data.signedIn)
    return (
      <p className="muted dash-empty-line">
        {t('Connecte-toi avec Discord pour retrouver tes organisations.')} <Link href="/orgs">{t('Organisations →')}</Link>
      </p>
    )
  if (!data.orgs.length)
    return (
      <p className="muted dash-empty-line">
        {t('Tu n’es dans aucune organisation.')} <Link href="/orgs/new">{t('Créer la tienne →')}</Link>
      </p>
    )
  return (
    <ul className={`my-orgs${compact ? ' is-compact' : ''}`}>
      {data.orgs.map((o) => (
        <li key={o.slug}>
          <Link href={`/orgs/${o.slug}`} className="my-org">
            <span className="my-org-logo">{o.logo ? <img src={o.logo} alt="" /> : <b>{o.tag.slice(0, 4)}</b>}</span>
            <span className="my-org-body">
              <b>{o.name}</b>
              <small>
                {compact && o.event ? (
                  <>
                    {o.event.title} · <When iso={o.event.at} mode="short" />
                  </>
                ) : (
                  o.rank
                )}
                {compact ? null : ` · ${nb(o.members, 'membre', 'membres')}`}
                {!compact && o.requests ? ` · ${nb(o.requests, 'demande ouverte', 'demandes ouvertes')}` : ''}
              </small>
              {o.event && !compact ? (
                <small className="my-org-next">
                  <Icon name="i-event" size={13} />
                  <span>{o.event.title}</span>
                  <b>
                    <When iso={o.event.at} mode="short" />
                  </b>
                </small>
              ) : null}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
