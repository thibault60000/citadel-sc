'use client'

import Link from '@/components/link'
import { useRouter } from 'next/navigation'
import { track } from '@/lib/analytics/client'
import { addToCart, clearCart, removeFromCart, setQty, useCart } from '@/lib/cart/store'
import { articles, type CartItem } from '@/lib/cart/types'
import { InlineConfirm } from './floating'
import { Icon } from './icon'
import { useHref, useT } from '@/i18n/client'
import { nb } from '@/lib/ui'

// on a shop tile: buy it here (pins the shop), again to take it out
export function CartPin({ item, at }: { item: CartItem; at: string }) {
  const t = useT()
  const line = useCart().find((l) => l.key === item.key)
  const here = line?.pin === at
  const label = here ? t('Retirer du panier') : line ? t('L’acheter plutôt ici') : t('Ajouter au panier, acheté ici')
  return (
    <button
      type="button"
      className={`cart-pin${here ? ' is-on' : line ? ' is-alt' : ''}`}
      title={label}
      aria-label={label}
      aria-pressed={here}
      onClick={() => (here ? removeFromCart(item.key) : addToCart(item, at))}
    >
      <Icon name={here ? 'i-check' : 'i-cart'} size={15} />
      <span>{here ? t('Ici') : '+'}</span>
    </button>
  )
}

// in a section head; the planner picks the shop
export function CartAdd({ item, icon }: { item: CartItem; icon?: boolean }) {
  const t = useT()
  const line = useCart().find((l) => l.key === item.key)
  if (line)
    return (
      <span className={`cart-add is-in${icon ? ' cart-add--icon' : ''}`}>
        <Link href="/cart" title={icon ? t('Dans le panier') : undefined} aria-label={icon ? t('Dans le panier') : undefined}>
          <Icon name="i-check" size={15} />
          {icon ? null : (
            <span className="cart-add-label">
              {t('Dans le panier')}
              {line.pin ? ` · ${line.offers.find((o) => o.at === line.pin)?.name ?? ''}` : ''}
            </span>
          )}
        </Link>
        <button type="button" onClick={() => removeFromCart(item.key)} aria-label={t('Retirer du panier')} title={t('Retirer du panier')}>
          ×
        </button>
      </span>
    )
  return (
    <button
      type="button"
      className={`cart-add${icon ? ' cart-add--icon' : ''}`}
      onClick={() => addToCart(item, null)}
      title={icon ? t('Ajouter au panier') : undefined}
      aria-label={icon ? t('Ajouter au panier') : undefined}
    >
      <Icon name="i-cart" size={15} />
      {icon ? null : t('Ajouter au panier')}
    </button>
  )
}

// in the cart page head, asked twice
export function CartClear() {
  const t = useT()
  const lines = useCart()
  const count = articles(lines)
  if (!count) return null
  return (
    <div className="page-head-actions">
      <InlineConfirm label={t('Vider le panier')} question={t('Vider le panier ({n}) ?', { n: nb(count, 'article') })} yes={t('Vider')} onConfirm={clearCart} />
    </div>
  )
}

// a /routes trade route into the cart: bought at one terminal, sold at the other, then the run planned
export function RouteToCart({ item, scu }: { item: CartItem; scu: number }) {
  const t = useT()
  const href = useHref()
  const router = useRouter()
  const inside = useCart().some((l) => l.key === item.key)
  return (
    <button
      type="button"
      className={`btn route-go${inside ? ' is-in' : ''}`}
      onClick={() => {
        addToCart(item, null)
        setQty(item.key, scu)
        track('route_to_cart', { commodity: item.name, from: item.offers[0]?.at ?? null, to: item.sell?.at ?? null, scu })
        router.push(href('/cart'))
      }}
    >
      <Icon name={inside ? 'i-check' : 'i-route'} size={15} />
      {inside ? t('Dans le panier · voir') : t('Faire cette route')}
    </button>
  )
}
