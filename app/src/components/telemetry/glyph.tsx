import type { CSSProperties } from 'react'
import { GLYPHS, type GlyphName } from 'citadelle-app/core/lib/glyphs'

// a desktop app pictogram drawn inline (the site has no sprite for them), with the site's icon stroke
export function Glyph({ name, size = 18, className, style }: { name: GlyphName; size?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="miter"
      strokeLinecap="square"
      aria-hidden="true"
      focusable="false"
    >
      <path d={GLYPHS[name]} />
    </svg>
  )
}

export type { GlyphName }
