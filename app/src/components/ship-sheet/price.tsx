import Link from '@/components/link'
import { BuySpot } from '@/components/buy-spot'
import { CartAdd } from '@/components/cart-buttons'
import { Icon } from '@/components/icon'
import { SpotTile } from '@/components/linked'
import { PriceChartButton } from '@/components/price-chart-button'
import { RouteAdvice } from '@/components/route-hint'
import { Stat } from '@/components/ship-stats'
import type { Ship } from '@/lib/data'
import { offerAt } from '@/lib/cart/offers'
import type { CartItem } from '@/lib/cart/types'
import { placeHref } from '@/lib/links'
import { itemKey } from '@/lib/prices/history'
import { num } from '@/lib/ui'
import { t } from '@/i18n/runtime'
import type { Rank } from './figures'

const PLEDGE: Record<string, string> = {
  always: 'En vente permanente',
  limited: 'Ventes ponctuelles',
  promo: 'Récompense ou promotion',
  gone: 'Plus vendu',
}

export function PricePanel({ s, rank, cart }: { s: Ship; rank: Rank; cart: CartItem | null }) {
  return (
    <section className="panel block" id="price-panel">
      <div className="block-head">
        <h2>
          <Icon name="i-coins" size={18} /> {t("Prix et où l'acheter")}
        </h2>
        {cart ? <CartAdd item={cart} /> : null}
      </div>
      <div className="sstats">
        {s.buy[0] ? (
          <Stat
            icon="price"
            tone="green"
            label={t('Achat en jeu dès')}
            value={num(s.buy[0].price)}
            unit="aUEC"
            sub={s.buy.length > 1 ? t('{n} points de vente', { n: s.buy.length }) : s.buy[0].place}
            st={rank((x) => x.buy[0]?.price, true)}
            verb={t('moins cher que')}
          />
        ) : null}
        {s.rent[0] ? <Stat icon="claim" tone="green" label={t('Location dès')} value={num(s.rent[0].price)} unit={`aUEC / ${t('jour')}`} /> : null}
        {s.msrp || s.release?.pledge ? (
          <Stat
            icon="price"
            tone="violet"
            label={t('Prix réel')}
            value={s.msrp ? num(s.msrp) : '—'}
            unit={s.msrp ? 'USD' : undefined}
            sub={s.release?.pledge ? t(PLEDGE[s.release.pledge]) : undefined}
          />
        ) : null}
      </div>
      {cart ? <RouteAdvice item={cart} /> : null}
      {s.buy.length ? (
        <>
          <h3 className="lo-title">
            {t('Achat')}
            <PriceChartButton kind="item" id={itemKey('ship', s.slug)} title={s.name} sub={t('Achat en jeu')} />
          </h3>
          <div className="spots">
            {s.buy.map((b) => (
              <BuySpot key={b.place + b.system} item={cart} offer={cart ? offerAt(cart.offers, b.place, b.system) : null} href={placeHref(b.place, b.system)}>
                <b>{b.place}</b>
                <span>{b.system}</span>
                <div className="price">{t('Achat {price} aUEC', { price: num(b.price) })}</div>
              </BuySpot>
            ))}
          </div>
        </>
      ) : null}
      {s.rent.length ? (
        <>
          <h3 className="lo-title">
            <Link href="/rental">{t('Location')}</Link>
            <PriceChartButton kind="item" id={itemKey('rent', s.slug)} title={s.name} sub={t('Location, prix par jour')} />
          </h3>
          <div className="spots">
            {s.rent.slice(0, 8).map((b) => (
              <SpotTile key={b.place + b.system} href={placeHref(b.place, b.system)}>
                <b>{b.place}</b>
                <span>{b.system}</span>
                <div className="price">
                  {num(b.price)} aUEC / {t('jour')}
                </div>
              </SpotTile>
            ))}
          </div>
        </>
      ) : null}
    </section>
  )
}
