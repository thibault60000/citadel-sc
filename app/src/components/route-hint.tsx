'use client'

import { useEffect, useState } from 'react'
import { advise, detour, detourLabel, useRouteContext } from '@/lib/cart/route'
import { addToCart, useCart } from '@/lib/cart/store'
import type { CartItem } from '@/lib/cart/types'
import { num } from '@/lib/ui'
import { Icon } from './icon'
import { useT } from '@/i18n/client'

// browser only: the cart and the start live in localStorage
function useMounted() {
  const [on, setOn] = useState(false)
  useEffect(() => setOn(true), [])
  return on
}

// on a shop tile: how far it is from the run already planned, the best one marked
export function RouteHint({ item, at }: { item: CartItem; at: string }) {
  const t = useT()
  const ctx = useRouteContext(item.key)
  const mounted = useMounted()
  if (!mounted || !ctx) return null
  const offer = item.offers.find((o) => o.at === at)
  if (!offer) return null
  const d = detour(ctx, offer.pos)
  const best = advise(ctx, item.offers)?.offer.at === at
  const tone = best ? 'is-best' : d.minutes <= 7 ? 'is-near' : d.minutes >= 30 ? 'is-far' : ''
  return (
    <span
      className={`route-hint ${tone}`}
      title={ctx.from === 'run' ? t('Mesuré depuis les arrêts déjà prévus dans ton panier') : t('Mesuré depuis ton point de départ')}
    >
      {best ? <Icon name="i-check" size={12} /> : <Icon name="i-route" size={12} />}
      {best ? `${t('Conseillé')} · ` : ''}
      {detourLabel(d.minutes, d.near)}
    </span>
  )
}

// above a shop list: the shop that fits the run, with one-click buy
export function RouteAdvice({ item }: { item: CartItem }) {
  const t = useT()
  const ctx = useRouteContext(item.key)
  const line = useCart().find((l) => l.key === item.key)
  const mounted = useMounted()
  if (!mounted || item.offers.length < 2) return null
  if (!ctx) return null
  const best = advise(ctx, item.offers)
  if (!best) return null
  const cheapest = item.offers.reduce((a, b) => (b.price < a.price ? b : a))
  const extra = best.offer.price - cheapest.price
  const here = line?.pin === best.offer.at
  return (
    <p className="route-advice">
      <Icon name="i-route" size={14} />
      <span>
        {ctx.from === 'run' ? t('Pour ton itinéraire') : t('Depuis {from}', { from: ctx.startLabel ?? t('ton départ') })}
        {t(', le plus simple :')} <b>{best.offer.name}</b> {t('à {price} aUEC', { price: num(best.offer.price) })}, {detourLabel(best.minutes, best.near)}
        {extra > 0 ? (
          <span className="muted"> · {t('{n} de plus que le moins cher ({name})', { n: num(extra), name: cheapest.name })}</span>
        ) : (
          <span className="route-advice-cheap"> · {t('aussi le moins cher')}</span>
        )}
      </span>
      {here ? (
        <span className="route-advice-done">
          <Icon name="i-check" size={13} /> {t('Prévu ici')}
        </span>
      ) : (
        <button type="button" onClick={() => addToCart(item, best.offer.at)}>
          <Icon name="i-cart" size={13} /> {t('L’acheter là')}
        </button>
      )}
    </p>
  )
}
