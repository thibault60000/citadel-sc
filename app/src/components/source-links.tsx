import type { SourceLink } from '@/lib/source-links'
import { t } from '@/i18n/runtime'
import { Icon } from './icon'
import '@/styles/source-links.css'

// quiet buttons under a sheet's header, linking to the same thing on other sites
export function SourceLinks({ links }: { links: SourceLink[] }) {
  if (!links.length) return null
  return (
    <nav className="src-links" aria-label={t('Voir ailleurs')}>
      {links.map((l) => (
        <a key={l.key} className="src-link" href={l.href} title={t(l.title)} target="_blank" rel="noopener noreferrer">
          {l.label}
          <Icon name="i-external" size={11} />
        </a>
      ))}
    </nav>
  )
}
