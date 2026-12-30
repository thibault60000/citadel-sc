'use client'

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

// drawn on <body> at fixed coordinates so no panel, scrolling table or later section can cut or cover it
// hover or focus shows it, a tap pins it; Escape, a scroll or a tap elsewhere close it
export function FloatTip({
  label,
  button,
  className,
  width = 320,
  children,
}: {
  label: string
  button: ReactNode
  className?: string
  width?: number
  children: ReactNode
}) {
  const btn = useRef<HTMLButtonElement>(null)
  const card = useRef<HTMLSpanElement>(null)
  const [pos, setPos] = useState<{ x: number; y: number; w: number; up: boolean; max?: number | null } | null>(null)
  const [pinned, setPinned] = useState(false)

  const show = () => {
    const r = btn.current?.getBoundingClientRect()
    if (!r) return
    const w = Math.min(width, window.innerWidth - 16)
    const x = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8))
    const up = r.bottom + 320 > window.innerHeight && r.top > window.innerHeight - r.bottom
    setPos({ x, y: up ? r.top - 8 : r.bottom + 8, w, up })
  }
  const hide = () => {
    setPos(null)
    setPinned(false)
  }

  // once drawn, the real height picks the side with room, else the roomier one with the card capped and scrolling
  // never over its button, which would close it under the pointer
  useLayoutEffect(() => {
    const c = card.current
    const r = btn.current?.getBoundingClientRect()
    if (!pos || !c || !r) return
    // full height, even while capped
    const h = c.scrollHeight
    const below = window.innerHeight - r.bottom - 16
    const above = r.top - 16
    const up = h <= below ? false : h <= above ? true : above > below
    const max = h <= (up ? above : below) ? null : Math.max(120, up ? above : below)
    const y = up ? r.top - 8 : r.bottom + 8
    if (up !== pos.up || y !== pos.y || max !== (pos.max ?? null)) setPos({ ...pos, up, y, max })
  }, [pos])

  useEffect(() => {
    if (!pos) return
    const out = (e: PointerEvent) => {
      if (!btn.current?.contains(e.target as Node) && !card.current?.contains(e.target as Node)) hide()
    }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && hide()
    window.addEventListener('scroll', hide, { passive: true, capture: true })
    window.addEventListener('resize', hide)
    document.addEventListener('pointerdown', out)
    document.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('scroll', hide, { capture: true })
      window.removeEventListener('resize', hide)
      document.removeEventListener('pointerdown', out)
      document.removeEventListener('keydown', key)
    }
  }, [pos])

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={className}
        aria-label={label}
        aria-expanded={Boolean(pos)}
        onPointerEnter={(e) => e.pointerType === 'mouse' && show()}
        onPointerLeave={(e) => e.pointerType === 'mouse' && !pinned && setPos(null)}
        onFocus={show}
        onBlur={() => !pinned && setPos(null)}
        onClick={() => (pinned ? hide() : (show(), setPinned(true)))}
      >
        {button}
      </button>
      {pos
        ? createPortal(
            <span
              ref={card}
              className={`ftip${pos.up ? ' is-up' : ''}`}
              role="tooltip"
              style={{ left: pos.x, top: pos.y, width: pos.w, ...(pos.max ? { maxHeight: pos.max, overflowY: 'auto' } : {}) }}
            >
              {children}
            </span>,
            document.body,
          )
        : null}
    </>
  )
}
