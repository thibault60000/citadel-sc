'use client'

// next/link with the visitor's language: site paths ("/ships") get the prefix ("/en/ships"), others pass untouched
// use it for every internal link. Prefetch waits for intent (hover, focus, touch) so pages full of cards and the
// dock do not fetch every page they link to; an explicit prefetch prop wins
import NextLink from 'next/link'
import { useState, type ComponentProps } from 'react'
import { localePath } from '@/i18n/config'
import { useLang } from '@/i18n/client'

export default function Link({ href, prefetch, onMouseEnter, onFocus, onTouchStart, ...rest }: ComponentProps<typeof NextLink>) {
  const lang = useLang()
  const [wanted, setWanted] = useState(false)
  const own = prefetch !== undefined
  return (
    <NextLink
      href={typeof href === 'string' ? localePath(lang, href) : href}
      prefetch={own ? prefetch : wanted ? null : false}
      onMouseEnter={(e) => (own || setWanted(true), onMouseEnter?.(e))}
      onFocus={(e) => (own || setWanted(true), onFocus?.(e))}
      onTouchStart={(e) => (own || setWanted(true), onTouchStart?.(e))}
      {...rest}
    />
  )
}

// "see more" link, the arrow added after the text
export function MoreLink({ className, children, ...rest }: ComponentProps<typeof NextLink>) {
  return (
    <Link className={className ? `link-more ${className}` : 'link-more'} {...rest}>
      {children} →
    </Link>
  )
}
