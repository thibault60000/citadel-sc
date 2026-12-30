'use client'

import Link from '@/components/link'
import { usePathname } from 'next/navigation'
import { clearCart, removeFromCart, useCart } from '@/lib/cart/store'
import { articles, type CartKind } from '@/lib/cart/types'
import { compact, nb, num } from '@/lib/ui'
import { useT } from '@/i18n/client'
import { stripLang } from '@/i18n/config'
import { Fab, FabHead, InlineConfirm } from './floating'
import { Icon, type IconName } from './icon'
import { Pic } from './pic'

const KIND_ICON: Record<CartKind, IconName> = { ship: 'i-ship', gear: 'i-helmet', mining: 'i-pick', item: 'i-box', component: 'i-chip', trade: 'i-box' }

// always one click away: contents, best cost, the route and a way to empty it
export function CartFab() {
  const t = useT()
  const lines = useCart()
  const path = usePathname()
  const count = articles(lines)
  const priceOf = (l: (typeof lines)[number]) => (l.offers.find((x) => x.at === l.pin) ?? l.offers[0])?.price ?? 0
  const total = lines.reduce((n, l) => n + priceOf(l) * l.qty, 0)

  if (stripLang(path) === '/cart') return null
  return (
    <Fab
      id="cart"
      tone="cyan"
      icon="i-cart"
      count={count}
      label={t('Panier')}
      value={t('dès {price} aUEC', { price: compact(total) })}
      title={count ? t('Panier : {articles}', { articles: nb(count, 'article') }) : t('Panier vide')}
      name={t('Panier')}
    >
      <FabHead
        icon="i-cart"
        title={t('Panier')}
        sub={count ? t('{articles} · dès {price} aUEC', { articles: nb(count, 'article'), price: num(total) }) : t('Vide pour l’instant')}
      />
      {lines.length ? (
        <>
          <ul className="fab-list">
            {lines.map((l) => (
              <li key={l.key} className="fab-row">
                <Link href={l.href} className="fab-row-pic">
                  <Pic src={l.image} alt="" icon={KIND_ICON[l.kind]} width={52} />
                </Link>
                <Link href={l.href} className="fab-row-main">
                  <b>{t(l.name)}</b>
                  <span>
                    {l.kind === 'trade' ? `${num(l.qty)} SCU × ` : l.qty > 1 ? `${l.qty} × ` : ''}
                    {num(priceOf(l))} aUEC
                    {l.sell ? ` → ${l.sell.name}` : ''}
                    {l.pin ? ` · ${l.offers.find((o) => o.at === l.pin)?.name ?? ''}` : ''}
                  </span>
                </Link>
                <button
                  type="button"
                  className="fab-row-x"
                  onClick={() => removeFromCart(l.key)}
                  aria-label={t('Retirer {name}', { name: t(l.name) })}

                  title={t('Retirer du panier')}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <div className="fab-foot">
            <Link href="/cart" className="fab-go">
              <Icon name="i-route" size={16} />
              {t('Voir l’itinéraire')}
            </Link>
            <InlineConfirm label={t('Vider le panier')} question={t('Vider le panier ?')} yes={t('Vider')} onConfirm={clearCart} />
          </div>
        </>
      ) : (
        <div className="fab-empty">
          <div className="fab-empty-links">
            <Link href="/ships" className="chip chip--link">
              <Icon name="i-ship" size={13} /> {t('Vaisseaux')}
            </Link>
            <Link href="/gear" className="chip chip--link">
              <Icon name="i-helmet" size={13} /> {t('Équipement')}
            </Link>
            <Link href="/mining/gear" className="chip chip--link">
              <Icon name="i-pick" size={13} /> {t('Minage')}
            </Link>
          </div>
        </div>
      )}
    </Fab>
  )
}
