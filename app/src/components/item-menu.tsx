'use client'

import Link from '@/components/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { famKey } from '@/lib/compare/families'
import { addCompare, compareHref, lotOf, removeCompare, useCompare } from '@/lib/compare/store'
import { addToCart, removeFromCart, useCart } from '@/lib/cart/store'
import { hasMenu, type ItemMenuData } from '@/lib/item-menu'
import { useT } from '@/i18n/client'
import { Icon } from './icon'
import '@/styles/item-menu.css'

// a plain click opens a small menu (page, blueprint, compare, buy); ctrl/middle click still opens a new tab
// with nothing else to offer it stays a plain link
export function ItemLink({
  href,
  name,
  menu,
  className,
  children,
}: {
  href: string
  name: string
  menu: ItemMenuData | null | undefined
  className?: string
  children: ReactNode
}) {
  const a = useRef<HTMLAnchorElement>(null)
  const [pos, setPos] = useState<{ x: number; y: number; up: boolean; root: Element } | null>(null)
  if (!hasMenu(menu))
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    )
  const open = (e: React.MouseEvent) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    e.stopPropagation()
    if (pos) return setPos(null)
    const r = a.current!.getBoundingClientRect()
    // its widest (styles/item-menu.css), kept inside the window
    const w = Math.min(280, window.innerWidth - 16)
    const up = r.bottom + 220 > window.innerHeight && r.top > window.innerHeight - r.bottom
    setPos({
      x: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)),
      y: up ? r.top - 6 : r.bottom + 6,
      up,
      // a modal <dialog> sits in the top layer, so the menu goes inside it or it would open behind
      root: a.current!.closest('dialog') ?? document.body,
    })
  }
  return (
    <>
      <Link ref={a} href={href} className={className} onClick={open} aria-haspopup="menu" aria-expanded={Boolean(pos)}>
        {children}
      </Link>
      {pos ? createPortal(<Menu href={href} name={name} menu={menu} pos={pos} anchor={a} onClose={() => setPos(null)} />, pos.root) : null}
    </>
  )
}

function Menu({
  href,
  name,
  menu,
  pos,
  anchor,
  onClose,
}: {
  href: string
  name: string
  menu: ItemMenuData
  pos: { x: number; y: number; up: boolean }
  anchor: React.RefObject<HTMLAnchorElement | null>
  onClose: () => void
}) {
  const t = useT()
  const box = useRef<HTMLDivElement>(null)
  const path = usePathname()
  const first = useRef(path)
  const refs = useCompare()
  const lines = useCart()
  const compared = menu.compare ? refs.some((r) => r.key === menu.compare!.key) : false
  const lot = menu.compare ? lotOf(refs, famKey(menu.compare)) : []
  const inCart = menu.cart ? lines.some((l) => l.key === menu.cart!.key) : false

  // a new page, Escape, a scroll or a click elsewhere close it; it takes the focus so the keyboard can walk it
  useEffect(() => {
    if (path !== first.current) onClose()
  }, [path, onClose])
  useEffect(() => {
    box.current?.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true })
    const out = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node) && !anchor.current?.contains(e.target as Node)) onClose()
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // in a dialog, Escape closes the menu only, not the dialog
      e.preventDefault()
      e.stopPropagation()
      onClose()
      anchor.current?.focus()
    }
    const scroll = (e: Event) => !box.current?.contains(e.target as Node) && onClose()
    document.addEventListener('pointerdown', out)
    document.addEventListener('keydown', key, true)
    window.addEventListener('scroll', scroll, { passive: true, capture: true })
    window.addEventListener('resize', onClose)
    return () => {
      document.removeEventListener('pointerdown', out)
      document.removeEventListener('keydown', key, true)
      window.removeEventListener('scroll', scroll, { capture: true })
      window.removeEventListener('resize', onClose)
    }
  }, [anchor, onClose])

  return (
    <div
      ref={box}
      className={`item-menu${pos.up ? ' is-up' : ''}`}
      style={{ left: pos.x, top: pos.y }}
      role="menu"
      aria-label={name}
      // a portal still bubbles through React: a click here must not reach the row or card under the link
      onClick={(e) => e.stopPropagation()}
    >
      <p className="item-menu-name">{name}</p>
      <Link href={href} role="menuitem" onClick={onClose}>
        <Icon name="i-chip" size={14} />
        {t('Voir la fiche')}
      </Link>
      {menu.plan ? (
        <Link href={menu.plan} role="menuitem" onClick={onClose}>
          <Icon name="i-wrench" size={14} />
          {t('Voir le plan de fabrication')}
        </Link>
      ) : null}
      {menu.compare ? (
        compared ? (
          <span className="item-menu-pair">
            <Link href={compareHref(lot.map((r) => r.key))} role="menuitem" onClick={onClose}>
              <Icon name="i-check" size={14} />
              {t('Ouvrir le comparateur')}
              {lot.length > 1 ? <small>{lot.length}</small> : null}
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => removeCompare(menu.compare!.key)}
              aria-label={t('Retirer du comparateur')}
              title={t('Retirer du comparateur')}
            >
              ×
            </button>
          </span>
        ) : (
          <button type="button" role="menuitem" onClick={() => addCompare(menu.compare!)}>
            <Icon name="i-swap" size={14} />
            {t('Ajouter au comparateur')}
          </button>
        )
      ) : null}
      {menu.cart ? (
        inCart ? (
          <span className="item-menu-pair">
            <Link href="/cart" role="menuitem" onClick={onClose}>
              <Icon name="i-check" size={14} />
              {t('Dans le panier')}
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => removeFromCart(menu.cart!.key)}
              aria-label={t('Retirer du panier')}
              title={t('Retirer du panier')}
            >
              ×
            </button>
          </span>
        ) : (
          <button type="button" role="menuitem" onClick={() => addToCart(menu.cart!, null)}>
            <Icon name="i-cart" size={14} />
            {t('Ajouter au panier')}
          </button>
        )
      ) : null}
    </div>
  )
}
