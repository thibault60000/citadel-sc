// turns a trade route (/routes, a commodity sheet) into a cart line; server only
import { t } from '@/i18n/runtime'
import type { TradeSpot } from '../trade/types'
import { cartOffers } from './offers'
import type { CartItem } from './types'

export function routeItem(r: { commodity: string; slug: string; from: TradeSpot; to: TradeSpot }, image: string | null): CartItem {
  const offer = (spot: TradeSpot) => cartOffers([{ place: spot.place, system: spot.system, price: spot.price, shop: spot.terminal }])[0]
  const buy = offer(r.from)
  return {
    key: `trade:${r.slug}:${r.from.terminal}>${r.to.terminal}`,
    kind: 'trade',
    name: t(r.commodity),
    href: `/trade/${r.slug}`,
    image,
    offers: buy ? [buy] : [],
    sell: offer(r.to),
  }
}
