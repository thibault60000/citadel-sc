import type { ModulePrice } from '@/lib/ships/modules'

// a module's two price cells, in game (aUEC, where) and in the pledge store (dollars)
// shared by the bay picker (browser) and the notes (server), each passing its own `t`
type T = (text: string, vars?: Record<string, string | number>) => string

type PriceState = 'free' | 'paid' | 'unknown'

/** @public used by the data repo (la-citadelle-donnees) */
export function priceState(p?: ModulePrice): PriceState {
  if (p?.stock) return 'free'
  if (p?.auec || p?.usd) return 'paid'
  return 'unknown'
}

// fitted from the start, sold in a shop, sold nowhere, or unknown
export function GamePrice({ price, t }: { price?: ModulePrice; t: T }) {
  const place = [price?.where ? t(price.where) : null, price?.sides ? t(price.sides) : null].filter(Boolean).join(' · ')
  if (price?.stock) {
    const again = price.auec ? [t('Rachat : {price} aUEC', { price: price.auec }), place].filter(Boolean).join(' · ') : t('Monté d’origine')
    return (
      <>
        <b className="mp mp--free">{t('Inclus')}</b>
        <small>{again}</small>
      </>
    )
  }
  if (price?.auec)
    return (
      <>
        <b className="mp">{price.auec} aUEC</b>
        {place ? <small>{place}</small> : null}
      </>
    )
  if (price?.noShop) return <span className="mp mp--none">{t('Pas vendu en jeu')}</span>
  return <span className="mp mp--none">—</span>
}

export function StorePrice({ price, t }: { price?: ModulePrice; t: T }) {
  if (!price?.usd) return <span className="mp mp--none">—</span>
  return (
    <>
      <b className="mp">{price.usd}</b>
      {price.sides ? <small>{t(price.sides)}</small> : null}
    </>
  )
}
