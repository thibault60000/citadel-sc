'use client'

import { useEffect, useState } from 'react'
import { Icon } from '@/components/icon'
import { DownloadLink } from '@/components/companion-client'
import { RepoLink } from '@/components/repo-link'
import { useLang, useT } from '@/i18n/client'
import { DEFAULT_LANG, LANGS, LANG_INFO, type Lang } from '@/i18n/config'
import type { Os } from '@/lib/desktop/setup'

const MAIN_SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.citadelsc.com').replace(/\/$/, '')

export function MfdHeader({ version, downloadHref, os }: { version: string | null; downloadHref: string | null; os: Os }) {
  const t = useT()
  const lang = useLang()
  const [scrolled, setScrolled] = useState(false)
  const [isSubdomain, setIsSubdomain] = useState(true)

  useEffect(() => {
    const host = window.location.hostname.toLowerCase()
    setIsSubdomain(host.startsWith('mfd.'))
    const onScroll = () => setScrolled(window.scrollY > 18)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const langHref = (l: Lang) => {
    if (isSubdomain) return l === DEFAULT_LANG ? '/' : `/${l}`
    return l === DEFAULT_LANG ? '/mfd' : `/${l}/mfd`
  }

  const mainSiteHref = lang === DEFAULT_LANG ? MAIN_SITE : `${MAIN_SITE}/${lang}`

  return (
    <header className={`mfd-hd${scrolled ? ' is-scrolled' : ''}`}>
      <div className="mfd-hd-in">
        <a href="#top" className="mfd-brand">
          <Icon name="i-logo" size={24} className="mfd-brand-ico" />
          <span className="mfd-brand-name">
            {t('Citadel MFD')}
            {version && <em>v{version}</em>}
          </span>
        </a>

        <nav className="mfd-nav" aria-label={t('Navigation')}>
          <a href="#adaptive">{t('En direct')}</a>
          <a href="#features">{t('Carte 3D')}</a>
          <a href="#hardware">{t('Écrans')}</a>
          <a href="#themes">{t('Thèmes')}</a>
          <a href="#widgets">{t('Widgets')}</a>
          <a href="#patch-notes" className="mfd-nav-patch">
            {t('Patch notes')}
          </a>
          <a href="#install">{t('Installer')}</a>
        </nav>

        <div className="mfd-hd-act">
          <div className="mfd-langs" role="group" aria-label={t('Langue')}>
            {LANGS.map((l) => (
              <a
                key={l}
                href={langHref(l)}
                hrefLang={LANG_INFO[l].intl}
                className={l === lang ? 'is-on' : undefined}
                aria-current={l === lang ? 'page' : undefined}
              >
                {l.toUpperCase()}
              </a>
            ))}
          </div>

          <a className="mfd-site-link" href={mainSiteHref} rel="noopener">
            {t('Citadel')} <span aria-hidden="true">↗</span>
          </a>

          {downloadHref ? (
            <DownloadLink className="btn mfd-hd-dl" href={downloadHref} os={os} from="mfd-header">
              <Icon name="i-download" size={15} />
              <span>{t('Télécharger')}</span>
            </DownloadLink>
          ) : (
            <a className="btn mfd-hd-dl" href="#install">
              {t('Installer')}
            </a>
          )}

          <RepoLink repo="app" label={t('Le code de l’app sur GitHub')} className="mfd-repo" />
        </div>
      </div>
    </header>
  )
}

export function MfdFooter({ version }: { version: string | null }) {
  const t = useT()
  const lang = useLang()
  const mainSiteHref = lang === DEFAULT_LANG ? MAIN_SITE : `${MAIN_SITE}/${lang}`
  const telemetryHref = lang === DEFAULT_LANG ? '/companion/telemetry' : `/${lang}/companion/telemetry`

  return (
    <footer className="mfd-ft">
      <div className="mfd-wrap mfd-ft-in">
        <div className="mfd-ft-brand">
          <Icon name="i-logo" size={20} />
          <strong>{t('Citadel MFD')}</strong>
          {version && <span className="mfd-ft-ver">v{version}</span>}
          <span className="mfd-ft-sep" aria-hidden="true">
            ·
          </span>
          <span>{t('App compagnon gratuite pour Star Citizen · Windows & Linux')}</span>
        </div>
        <div className="mfd-ft-links">
          <a href="#patch-notes">{t('Patch notes')}</a>
          <a href={telemetryHref}>{t('Le guide de la télémétrie')}</a>
          <a href="#install">{t('Empreintes SHA-256')}</a>
          <a href={mainSiteHref} rel="noopener">
            {t('Encyclopédie Citadel')} ↗
          </a>
        </div>
      </div>
    </footer>
  )
}
