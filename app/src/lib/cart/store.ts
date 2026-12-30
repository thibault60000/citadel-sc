// cart in localStorage, shared by every component and tab
import { localStore } from '../local-store'
import { track } from '../analytics/client'
import type { Pos } from '../play/types'
import type { Mode } from './optimize'
import type { CartItem, CartLine } from './types'

const KEY = 'citadelle.cart.v1'
const valid = (l: unknown): l is CartLine =>
  Boolean(l && typeof l === 'object' && typeof (l as CartLine).key === 'string' && Array.isArray((l as CartLine).offers))

const store = localStore<CartLine[]>(KEY, [], (v) => (Array.isArray(v) ? v.filter(valid) : []))
const read = store.get
const write = store.set

export const useCart = store.use

// adds an item or refreshes its shops; `pin` picks the shop, undefined keeps the current one
export function addToCart(item: CartItem, pin?: string | null) {
  const lines = read()
  const old = lines.find((l) => l.key === item.key)
  const line: CartLine = { ...item, qty: old?.qty ?? 1, pin: pin === undefined ? (old?.pin ?? null) : pin }
  write(old ? lines.map((l) => (l.key === item.key ? line : l)) : [...lines, line])
  if (!old) track('cart_item_added', { kind: item.kind, item: item.name, cart_size: lines.length + 1 })
}

export function removeFromCart(key: string) {
  const lines = read()
  const gone = lines.find((l) => l.key === key)
  write(lines.filter((l) => l.key !== key))
  if (gone) track('cart_item_removed', { kind: gone.kind, item: gone.name, cart_size: lines.length - 1 })
}
export const setPin = (key: string, pin: string | null) => write(read().map((l) => (l.key === key ? { ...l, pin } : l)))
// a trade load counts SCU, up to the biggest holds; anything else is bought one by one
export const setQty = (key: string, qty: number) =>
  write(read().map((l) => (l.key === key ? { ...l, qty: Math.max(1, Math.min(l.kind === 'trade' ? 100_000 : 99, Math.round(qty) || 1)) } : l)))
export function clearCart() {
  const n = read().length
  write([])
  if (n) track('cart_cleared', { cart_size: n })
}

// ----------------------------------------------------------------- prefs --

// chosen on /cart, read by every shop list
interface CartPrefs {
  start?: string
  startLabel?: string
  startPos?: Pos
  mode?: Mode
}

const PREFS = 'citadelle.cart.prefs.v1'
const prefs = localStore<CartPrefs>(PREFS, {}, (v) => (v && typeof v === 'object' ? (v as CartPrefs) : {}))

export const usePrefs = prefs.use
export const setPrefs = (p: CartPrefs) => prefs.update((cur) => ({ ...cur, ...p }))
