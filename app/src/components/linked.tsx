// names that lead somewhere: a discreet link when the site has a page, plain text otherwise
import Link from '@/components/link'
import type { ReactNode } from 'react'
import { linkify } from '@/lib/links'

export function L({ href, children, className = 'ilink' }: { href: string | null | undefined; children: ReactNode; className?: string }) {
  return href ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <>{children}</>
  )
}

// hand-written text with the ships, places, ores and gear it names turned into links
export function Linked({ text, skip }: { text: string; skip?: string }) {
  return (
    <>
      {linkify(text, skip).map((p, i) =>
        typeof p === 'string' ? (
          p
        ) : (
          <Link key={i} href={p.href} className="ilink">
            {p.text}
          </Link>
        ),
      )}
    </>
  )
}

// a link only when the thing has a page
export function Chip({ href, tone = '', children }: { href: string | null | undefined; tone?: string; children: ReactNode }) {
  return href ? (
    <Link href={href} className={`chip chip--link ${tone}`}>
      {children}
    </Link>
  ) : (
    <span className={`chip ${tone}`}>{children}</span>
  )
}

// opens the place when it is on the star map
export function SpotTile({ href, children, className = '' }: { href: string | null | undefined; children: ReactNode; className?: string }) {
  return href ? (
    <Link href={href} className={`spot spot--link ${className}`.trim()}>
      {children}
    </Link>
  ) : (
    <div className={`spot ${className}`.trim()}>{children}</div>
  )
}
