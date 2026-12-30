import Link from '@/components/link'
import { MaterialDot, SOURCE } from '@/components/crafting'
import { CartAddAll, QualitySlider } from '@/components/blueprint-sheet'
import { CartAdd } from '@/components/cart-buttons'
import { Icon, type IconName } from '@/components/icon'
import { L } from '@/components/linked'
import { Block } from '@/components/page-layout'
import { PriceChartButton } from '@/components/price-chart-button'
import type { CartItem } from '@/lib/cart/types'
import { cartOffers } from '@/lib/cart/offers'
import { commodity } from '@/lib/data'
import { placeHref } from '@/lib/links'
import { qty } from '@/lib/crafting/quantity'
import type { Blueprint, CraftMaterial, MaterialSource } from '@/lib/crafting/types'
import { num } from '@/lib/ui'
import { t } from '@/i18n/runtime'

const SOURCE_ICON: Record<MaterialSource, IconName> = {
  ship: 'i-pick',
  ground: 'i-pick',
  fps: 'i-gem',
  refine: 'i-recycle',
  buy: 'i-cart',
  loot: 'i-box',
  event: 'i-event',
}

const matCart = (m: CraftMaterial): CartItem | null => {
  const c = m.commoditySlug ? commodity(m.commoditySlug) : undefined
  const offers = c ? cartOffers(c.buy) : []
  return c && offers.length
    ? { key: `item:commodity-${c.slug}`, kind: 'item', name: t(m.nameFr), href: `/trade/${c.slug}`, image: m.image ?? null, offers }
    : null
}
// terminal prices are per SCU; pieces have no price to multiply
export const slotPrice = (m: CraftMaterial, n: number, unit: string) => (m.buy && unit === 'SCU' ? m.buy.price * n : 0)

export function Materials({ b, mats, cost }: { b: Blueprint; mats: Map<string, CraftMaterial>; cost: number }) {
  const buyable = [
    ...new Map(
      b.costs.flatMap((c) => {
        const m = mats.get(c.material)
        const cart = m && slotPrice(m, c.quantity, c.unit) ? matCart(m) : null
        return cart ? [[cart.key, cart] as const] : []
      }),
    ).values(),
  ]
  const used = b.costs.filter((c) => mats.has(c.material))
  const tuned = used.some((c) => c.effects.length)
  return (
    <Block id="materials" label={t('Réunir les matériaux')}>
      <section className="bpx-step" id="materials" aria-labelledby="mats-title">
        <header className="bpx-step-head">
          <span className="bpx-step-n" aria-hidden="true">
            02
          </span>
          <div>
            <h2 id="mats-title">{t('Réunir les matériaux')}</h2>
            <p>
              {tuned
                ? t('Une ligne par pièce de l’objet. Règle la qualité de chaque matériau pour voir l’effet sur l’objet.')
                : t('Une ligne par pièce de l’objet, avec où trouver son matériau.')}
            </p>
          </div>
        </header>
        <ol className="bpx-mats">
          {b.costs.map((c, i) => {
            const m = mats.get(c.material)
            if (!m) return null
            const p = slotPrice(m, c.quantity, c.unit)
            const cart = p ? matCart(m) : null
            const href = m.oreSlug ? `/minerals/${m.oreSlug}` : m.commoditySlug ? `/trade/${m.commoditySlug}` : null
            return (
              <li key={`${c.slot}-${i}`} className="bpx-mat">
                <span className="bpx-mat-pic">
                  <MaterialDot m={m} size={52} />
                </span>
                <div className="bpx-mat-main">
                  <p className="bpx-mat-slot">{t(c.slot)}</p>
                  <h3>
                    <L href={href}>{t(m.nameFr)}</L>
                  </h3>
                  <ul className="bpx-src">
                    {m.sources.map((s) => {
                      const spot = (s === 'ship' || s === 'ground' || s === 'fps') && m.spots[0] ? m.spots[0] : null
                      return (
                        <li key={s} title={t(SOURCE[s].hint)}>
                          <Icon name={SOURCE_ICON[s]} size={14} />
                          <b>{t(SOURCE[s].label)}</b>
                          {s === 'buy' && m.buy ? (
                            <span>
                              {t('dès')} <em className="bpx-price">{num(m.buy.price)} aUEC/SCU</em> {t('à')}{' '}
                              <L href={placeHref(m.buy.place, m.buy.system)}>{t(m.buy.place)}</L>
                              {m.commoditySlug ? (
                                <PriceChartButton kind="commodity" id={m.commoditySlug} title={t(m.nameFr)} sub={t('Achat et vente, tous terminaux')} />
                              ) : null}
                            </span>
                          ) : null}
                          {spot ? (
                            <span>
                              {t('meilleur endroit :')} <L href={placeHref(spot.location, spot.system)}>{t(spot.location)}</L> · {spot.system}
                            </span>
                          ) : null}
                          {s === 'refine' ? <span>{t('la qualité du minerai est conservée')}</span> : null}
                          {(s === 'event' || s === 'loot') && m.note ? (
                            <span>
                              {t(m.note)}
                              {m.link ? (
                                <>
                                  {' '}
                                  <Link className="ilink" href={m.link.href}>
                                    {t(m.link.label)} →
                                  </Link>
                                </>
                              ) : null}
                            </span>
                          ) : null}
                        </li>
                      )
                    })}
                  </ul>
                </div>
                <div className="bpx-mat-qty">
                  <b>{qty(c.quantity, c.unit)}</b>
                  {p ? <span className="bpx-price">≈ {num(p)} aUEC</span> : <span>{t('à miner / récupérer')}</span>}
                  {c.minQuality > 1 ? <span className="bpx-min">{t('Qualité minimum {n}', { n: c.minQuality })}</span> : null}
                  {cart ? <CartAdd item={cart} icon /> : null}
                </div>
                <QualitySlider index={i} slot={c} material={t(m.nameFr)} />
              </li>
            )
          })}
        </ol>
        {cost || buyable.length ? (
          <div className="bpx-total">
            <p>
              <span>{t('Matériaux achetables')}</span>
              <b className="bpx-price">≈ {num(cost)} aUEC</b>
              <small>{t('au prix des terminaux (qualité standard).')}</small>
            </p>
            <CartAddAll items={buyable} />
          </div>
        ) : null}
      </section>
    </Block>
  )
}
