import Link from '@/components/link'
import { t } from '@/i18n/runtime'

// legend of the compact tile colours (commodity shelves, ore rarities); each entry toggles the filter it names
// tones are Hangar tokens (design/HANGAR.md §2)
export function ToneLegend({ label, items }: { label: string; items: { id: string; label: string; tone: string; href: string; on: boolean; n?: number }[] }) {
  return (
    <nav className="tone-legend" aria-label={label}>
      {items.map((x) => (
        <Link
          key={x.id}
          href={x.href}
          className={x.on ? 'is-on' : ''}
          aria-current={x.on ? 'true' : undefined}
          scroll={false}
          style={{ '--tint': `var(--${x.tone})` }}
        >
          <i aria-hidden="true" />
          {t(x.label)}
          {x.n != null ? <small>{x.n}</small> : null}
        </Link>
      ))}
    </nav>
  )
}
