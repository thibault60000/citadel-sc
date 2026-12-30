// links a listed part offers beside its page (blueprint, comparator, cart)
// drawn by components/item-menu.tsx, filled on both server and browser
import type { CartItem } from './cart/types'
import type { CompareRef } from './compare/types'

export interface ItemMenuData {
  compare: CompareRef | null
  cart: CartItem | null
  plan: string | null
}

export const hasMenu = (m: ItemMenuData | null | undefined): m is ItemMenuData => Boolean(m && (m.compare || m.cart || m.plan))

export const itemMenu = (m: ItemMenuData): ItemMenuData | null => (hasMenu(m) ? m : null)
