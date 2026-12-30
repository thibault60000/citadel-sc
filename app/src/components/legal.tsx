import Link from '@/components/link'
import type { ReactNode } from 'react'
import { msg, t } from '@/i18n/runtime'
import { PageHead } from '@/components/page-head'
import '@/styles/legal.css'

// shared layout of the legal pages, with their last change date and links to the two others
// server side, after initLang()

const PAGES = [
  { href: '/legal', label: msg('Mentions légales') },
  { href: '/privacy', label: msg('Confidentialité et cookies') },
  { href: '/terms', label: msg('Conditions d’utilisation') },
]

export function LegalPage({ path, eyebrow, title, lead, children }: { path: string; eyebrow: string; title: string; lead: string; children: ReactNode }) {
  return (
    <>
      <PageHead eyebrow={eyebrow} title={title}>
        <p>{lead}</p>
      </PageHead>
      <nav className="legal-nav" aria-label={t('Pages légales')}>
        {PAGES.map((p) => (
          <Link key={p.href} href={p.href} className={`chip chip--link${p.href === path ? ' is-on' : ''}`} aria-current={p.href === path ? 'page' : undefined}>
            {t(p.label)}
          </Link>
        ))}
      </nav>
      <div className="legal">{children}</div>
      <p className="legal-date muted">{t('Dernière mise à jour : 25 octobre 2026.')}</p>
    </>
  )
}

export function LegalSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section className="panel legal-section" id={id}>
      <h2>{title}</h2>
      {children}
    </section>
  )
}
