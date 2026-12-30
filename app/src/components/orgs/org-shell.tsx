// server-drawn frame of the organisation pages (banner, logo, name, links) and the view for non-members
import { t } from '@/i18n/runtime'
import { devLogin } from '@/lib/account/config'
import { DEV_NAMES } from '@/lib/orgs/dev'
import type { OrgRow } from '@/lib/orgs/db'
import { Icon } from '@/components/icon'
import { DevSwitch, SignInGate } from './sign-in-gate'

export const logoUrl = (o: Pick<OrgRow, 'slug' | 'logoV'>) => (o.logoV ? `/api/orgs/${encodeURIComponent(o.slug)}/image?k=logo&v=${o.logoV}` : null)
const bannerUrl = (o: Pick<OrgRow, 'slug' | 'bannerV'>) => (o.bannerV ? `/api/orgs/${encodeURIComponent(o.slug)}/image?k=banner&v=${o.bannerV}` : null)

export function OrgLogo({ org, size = 'l' }: { org: Pick<OrgRow, 'slug' | 'logoV' | 'tag'>; size?: 's' | 'm' | 'l' }) {
  const src = logoUrl(org)
  return <span className={`org-logo org-logo--${size}`}>{src ? <img src={src} alt="" /> : <span className="org-logo-tag">{org.tag.slice(0, 4)}</span>}</span>
}

export function OrgBanner({ org, children }: { org: OrgRow; children?: React.ReactNode }) {
  const src = bannerUrl(org)
  return (
    <header className="org-hero">
      <div className="org-hero-bg">{src ? <img src={src} alt="" /> : null}</div>
      <div className="org-hero-body">
        <OrgLogo org={org} />
        <div className="org-hero-text">
          <p className="org-kicker org-tone-green">
            {t('Organisation')} · [{org.tag}]
          </p>
          <h1>{org.name}</h1>
          {children}
        </div>
        <div className="org-hero-links">
          {org.website ? (
            <a className="btn btn--ghost" href={org.website} target="_blank" rel="noopener noreferrer nofollow">
              <Icon name="i-globe" size={16} /> {t('Site web')}
            </a>
          ) : null}
          {org.discord ? (
            <a className="btn btn--ghost" href={org.discord} target="_blank" rel="noopener noreferrer nofollow">
              <Icon name="i-external" size={16} /> Discord
            </a>
          ) : null}
        </div>
      </div>
    </header>
  )
}

const devNames = () => (devLogin() ? DEV_NAMES : null)

export function Gate() {
  return <SignInGate devNames={devNames()} />
}

export function DevBar({ name }: { name: string }) {
  return devLogin() ? <DevSwitch names={DEV_NAMES} current={name} /> : null
}
