// the tile opens the place, the button buys the item there
import type { ReactNode } from 'react'
import type { CartItem, CartOffer } from '@/lib/cart/types'
import { CartPin } from './cart-buttons'
import { SpotTile } from './linked'
import { RouteHint } from './route-hint'

export function BuySpot({
  item,
  offer,
  href,
  children,
}: {
  item: CartItem | null
  offer: CartOffer | null
  href: string | null | undefined
  children: ReactNode
}) {
  if (!item || !offer) return <SpotTile href={href}>{children}</SpotTile>
  return (
    <div className="buy-spot">
      <SpotTile href={href}>{children}</SpotTile>
      <CartPin item={item} at={offer.at} />
      <RouteHint item={item} at={offer.at} />
    </div>
  )
}
