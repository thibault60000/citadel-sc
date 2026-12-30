'use client'

import { useState, type CSSProperties, type ReactNode } from 'react'
import { Icon, type IconName } from './icon'
import { isProxied, sized } from '@/lib/images/key'

const WIDTHS = [640, 960, 1280, 1600]

// a placeholder glyph takes its section's colour (A play green, B ships blue, C gear violet, D economy amber)
// unless the context sets one (--glow: rarity, event…) or the caller passes a tint
const ICON_TINT: Partial<Record<IconName, string>> = {
  'i-compass': 'var(--green)',
  'i-event': 'var(--green)',
  'i-target': 'var(--green)',
  'i-orbit': 'var(--green)',
  'i-globe': 'var(--green)',
  'i-pin': 'var(--green)',
  'i-bookmark': 'var(--green)',
  'i-star': 'var(--green)',
  'i-news': 'var(--green)',
  'i-ship': 'var(--blue)',
  'i-swap': 'var(--blue)',
  'i-key': 'var(--blue)',
  'i-grid': 'var(--blue)',
  'i-chip': 'var(--violet)',
  'i-shield': 'var(--violet)',
  'i-helmet': 'var(--violet)',
  'i-pick': 'var(--violet)',
  'i-recycle': 'var(--violet)',
  'i-wrench': 'var(--violet)',
  'i-box': 'var(--amber)',
  'i-coins': 'var(--amber)',
  'i-gem': 'var(--amber)',
  'i-hex': 'var(--amber)',
  'i-cart': 'var(--amber)',
  'i-route': 'var(--amber)',
  'i-fuel': 'var(--amber)',
}

// the single stand-in for a missing picture, a flat tile with a glyph in its colour
function Placeholder({ icon = 'i-hex', tint, children }: { icon?: IconName; tint?: string; children?: ReactNode }) {
  const style: CSSProperties = { '--ph-icon': ICON_TINT[icon], '--ph-set': tint }
  return (
    <span className="placeholder-art" style={style} aria-hidden="true">
      {children ?? <Icon name={icon} size={46} />}
    </span>
  )
}

// remote picture that falls back to a drawn placeholder when missing or broken
export function Pic({
  src,
  alt,
  icon = 'i-hex',
  tone,
  tint,
  fallback,
  eager,
  width,
  sizes = '100vw',
}: {
  src: string | null | undefined
  alt: string
  icon?: IconName
  tone?: 'amber'
  // placeholder colour (css), over the context's and the glyph's
  tint?: string
  // own drawing for the placeholder, in place of the glyph
  fallback?: ReactNode
  eager?: boolean
  // rendered css width; asks the proxy for a smaller graded copy instead of the full 1600px one
  width?: number
  // with no width, the css sizes; the browser picks the copy that fills it
  sizes?: string
}) {
  const [broken, setBroken] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // side-by-side captures (cut gem beside its deposit) are cropped to the left half, or shown whole
  const [wide, setWide] = useState(false)
  const seen = (el: HTMLImageElement) => {
    setLoaded(true)
    setWide(el.naturalWidth / el.naturalHeight >= 1.9)
  }
  // served graded by /img (which also falls back from a missing thumbnail to the original): the css size on a plain
  // screen, twice that on high-dpi; with no size, the widths the screen may need
  const url = src && width ? sized(src, width * 2) : src
  const srcSet =
    !src || !isProxied(src)
      ? undefined
      : width
        ? `${sized(src, width)} 1x, ${sized(src, width * 2)} 2x`
        : WIDTHS.map((w) => `${sized(src, w)} ${w}w`).join(', ')
  // every picture glows in its context colour (--glow, cyan by default)
  const glow = <i className="pic-glow" aria-hidden="true" />
  if (!url || broken) {
    return (
      <>
        <Placeholder icon={icon} tint={tint ?? (tone ? `var(--${tone})` : undefined)}>
          {fallback}
        </Placeholder>
        {glow}
      </>
    )
  }
  return (
    <>
      <img
        src={url}
        srcSet={srcSet}
        sizes={srcSet && !width ? sizes : undefined}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'low'}
        decoding="async"
        data-fade={loaded || eager ? '1' : '0'}
        data-wide={wide ? '1' : undefined}
        onLoad={(e) => seen(e.currentTarget)}
        // already in the browser cache: loaded before react could listen
        ref={(el) => {
          if (el?.complete && el.naturalWidth && !loaded) seen(el)
        }}
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        // not for taking: no save menu, no drag to the desktop
        draggable={false}
        onContextMenu={(e) => e.preventDefault()}
      />
      {glow}
    </>
  )
}
