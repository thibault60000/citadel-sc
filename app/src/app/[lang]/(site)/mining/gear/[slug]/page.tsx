import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/json-ld'
import Link from '@/components/link'
import { notFound } from 'next/navigation'
import { BuySpot } from '@/components/buy-spot'
import { CartAdd } from '@/components/cart-buttons'
import { CompareToggle } from '@/components/compare-buttons'
import { RouteAdvice } from '@/components/route-hint'
import { L } from '@/components/linked'
import { OreGem } from '@/components/mining'
import { MiningArt } from '@/components/mining-art'
import { OreHold, podScale } from '@/components/ore-hold'
import { ItemHero, type HeroPrice } from '@/components/item-hero'
import { Icon } from '@/components/icon'
import { Pic } from '@/components/pic'
import { WikeloTrades } from '@/components/wikelo-trades'
import { PriceChartButton } from '@/components/price-chart-button'
import { itemKey } from '@/lib/prices/history'
import { blueprint, miningGear, ship, shipImage } from '@/lib/data'
import { placeRef, shortGear, splitShop } from '@/lib/links'
import { SIZE_HINT, byPrice, fitsOn, gearEntry, gearIcon, kindLabel, recommendedFor, scuText, statLines, takesModules } from '@/lib/mining/gear'
import { nb, num, RARITY_ORE } from '@/lib/ui'
import { pageMeta } from '@/lib/seo'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { refFor } from '@/lib/compare/build'
import { cartOffers, offerAt } from '@/lib/cart/offers'
import type { CartItem } from '@/lib/cart/types'
import { Block, LayoutBar, PageLayout, Zone } from '@/components/page-layout'
import { shipUrlSlug } from '@/lib/ships/url'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'

// built on first visit, cached until the next deploy or a day passes
export const revalidate = false
export const generateStaticParams = async () => []

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const e = gearEntry((await params).slug)
  if (!e) return { title: t('Matériel de minage') }
  const price = e.it.price != null ? ` ${t('En vente dès {price} aUEC.', { price: num(e.it.price) })}` : ''
  return pageMeta({
    title: t('{name} : {kind}, stats et où l’acheter — Star Citizen', { name: shortGear(e.name), kind: kindLabel(e).toLowerCase() }),
    description:
      t('{name}, {kind} de Star Citizen : ce que font ses stats, {shops}, vaisseaux compatibles et minerais pour lesquels il vaut le coup.', {
        name: e.name,
        kind: kindLabel(e).toLowerCase(),
        shops: nb(e.it.shops.length, 'boutique'),
      }) + price,
    path: `/mining/gear/${e.slug}`,
    image: e.it.image,
  })
}

// generic shop terminals in French; brand names stay as they are
const SHOP_FR: Record<string, string> = {
  'Refinery Shop': 'Boutique de la raffinerie',
  'Shop Terminal': 'Terminal de boutique',
  'Ship Parts': 'Pièces de vaisseau',
  'FPS Shop': 'Boutique d’équipement',
  Shop: 'Boutique',
}

export default async function MiningGearItemPage({ params }: Props) {
  await initLang()
  const slug = (await params).slug
  const e = gearEntry(slug)
  if (!e) notFound()
  const cref = refFor('mining', slug)
  const lines = statLines(e)
  const shops = byPrice(e.it.shops)
  const offers = cartOffers(shops.map((s) => ({ place: s.name, system: s.system, price: s.price, shop: splitShop(s.name).shop })))
  const cart: CartItem | null = offers.length
    ? { key: `mining:${slug}`, kind: 'mining', name: e.name, href: `/mining/gear/${slug}`, image: e.it.image ?? null, offers }
    : null
  const fits = fitsOn(e)
  const ores = recommendedFor(e.slug)
  const heads = e.kind === 'module' ? takesModules() : []
  const groundOrHand = (e.kind === 'laser' && e.it.size === 0) || e.kind === 'tool'
  const plan = blueprint(slug)
  const calc = e.kind === 'laser' || e.kind === 'module' || e.kind === 'gadget'
  // the figure that tells this kind of gear apart
  const glance: HeroPrice[] = [
    ...(e.kind === 'pod' ? [{ label: t('Capacité'), value: scuText(e.it.capacity) }] : []),
    ...(e.kind === 'laser' ? [{ label: t('Modules'), value: e.it.moduleSlots }] : []),
    ...(e.kind === 'module' && e.it.kind === 'active' ? [{ label: t('Charges'), value: `${e.it.uses ?? '?'} × ${e.it.duration ?? '?'} s` }] : []),
  ]
  // vehicles that take the pod, without paint and reward copies
  const vs = miningGear().vehicles
  const holds =
    e.kind === 'pod'
      ? e.it.vehicles.flatMap((x) => {
          const v = vs.find((o) => o.slug === x.slug)
          return v && !vs.some((o) => o !== v && v.slug.startsWith(`${o.slug}-`)) ? [{ v, count: x.count, stock: x.stock }] : []
        })
      : []

  return (
    <PageLayout id="mining-gear" label={t('les fiches matériel de minage')}>
      <>
        <WidePage />
        <Breadcrumbs
          trail={[
            [t('Matériel de minage'), '/mining/gear'],
            [e.name, `/mining/gear/${slug}`],
          ]}
        />
        <Link className="back" href="/mining/gear">
          ← {t('Matériel de minage')}
        </Link>
        <ItemHero
          edge="var(--violet)"
          image={e.it.image}
          alt={e.name}
          icon={gearIcon(e)}
          art={
            e.kind === 'pod' ? (
              <OreHold scu={e.it.capacity} pods={1} scale={podScale(e.it.capacity)} bare />
            ) : (
              <MiningArt kind={e.kind} size={e.kind === 'laser' ? e.it.size : null} maker={'manufacturer' in e.it ? e.it.manufacturer : null} />
            )
          }
          plate={kindLabel(e)}
          maker={'manufacturer' in e.it ? e.it.manufacturer : null}
          title={shortGear(e.name)}
          sub={shortGear(e.name) !== e.name ? e.name : null}
          meta={
            e.kind === 'laser' || (e.kind === 'pod' && !e.it.vehicles.some((v) => v.stock)) ? (
              <>
                {e.kind === 'laser' ? <span>{t(SIZE_HINT[e.it.size])}</span> : null}
                {e.kind === 'pod' && !e.it.vehicles.some((v) => v.stock) ? <span className="is-warn">{t('Améliorée')}</span> : null}
              </>
            ) : null
          }
          prices={[
            e.it.price != null
              ? {
                  label: t('En boutique dès'),
                  value: num(e.it.price),
                  unit: 'aUEC',
                  extra: <PriceChartButton kind="item" id={itemKey('mining', slug)} title={shortGear(e.name)} sub={t('Prix en boutique')} />,
                }
              : {
                  label: t('Prix'),
                  value: <span className="is-none">{t('Pas en boutique')}</span>,
                  extra: shops.length ? (
                    <PriceChartButton kind="item" id={itemKey('mining', slug)} title={shortGear(e.name)} sub={t('Prix en boutique')} />
                  ) : undefined,
                },
            ...(shops.length ? [{ label: t('Boutiques'), value: shops.length }] : []),
            ...glance,
          ]}
          actions={
            cref || plan || calc ? (
              <>
                {cref ? (
                  <div role="group" aria-label={t('Suivre cet objet')}>
                    <CompareToggle cref={cref} />
                  </div>
                ) : null}
                {plan || calc ? (
                  <div role="group" aria-label={t('Aller plus loin')}>
                    {plan ? (
                      <Link href={`/crafting/${plan.slug}`} className="shx-act" title={e.it.price != null ? t('Se fabrique aussi :') : t('Se fabrique :')}>
                        <Icon name="i-wrench" size={16} /> {t('Plan de fabrication')}
                      </Link>
                    ) : null}
                    {calc ? (
                      <Link href="/mining/calculator" className="shx-act">
                        <Icon name="i-pick" size={16} /> {t('Tester sur le calculateur')}
                      </Link>
                    ) : null}
                  </div>
                ) : null}
              </>
            ) : null
          }
          fine={<LayoutBar inline />}
        >
          {e.kind === 'tool' && e.slug !== 'pyro-ryt-multi-tool' ? (
            <p className="shx-note">
              {t('À fixer sur le')} <Link href="/mining/gear/pyro-ryt-multi-tool">{t('multi-outil Pyro RYT')}</Link>
              {t(', vendu à part.')}
            </p>
          ) : null}
        </ItemHero>
        <LayoutBar />
        <Zone id="body">
          {lines.length ? (
            <Block id="numbers" label={t('Ce que disent les chiffres')}>
              <Section title={t('Ce que disent les chiffres')} stacked>
                <div className="mg-stats panel">
                  {lines.map((l) => (
                    <div key={l.label} className={`mg-stat mg-stat--${l.tone}`}>
                      <span className="mg-stat-label">{l.label}</span>
                      <b className="mg-stat-val">{l.value}</b>
                    </div>
                  ))}
                </div>
              </Section>
            </Block>
          ) : null}

          <Block id="buy" label={t('Où l’acheter')}>
            <section className="section" id="buy">
              <div className="section-head">
                <div>
                  <h2>{t('Où l’acheter')}</h2>
                  {shops.length ? null : <p>{t('Aucune boutique ne le vend en ce moment.')}</p>}
                  {cart ? (
                    <div className="where-cart">
                      <CartAdd item={cart} />
                      <RouteAdvice item={cart} />
                    </div>
                  ) : null}
                </div>
              </div>
              {shops.length ? (
                <div className="spots">
                  {shops.map((s) => {
                    const { shop, location } = splitShop(s.name)
                    const place = placeRef(s.name, s.system)
                    return (
                      <BuySpot key={s.name} item={cart} offer={cart ? offerAt(cart.offers, s.name, s.system) : null} href={place?.href}>
                        <b>{t(place?.name ?? location)}</b>
                        <span>
                          {shop ? `${t(SHOP_FR[shop] ?? shop)} · ` : ''}
                          {s.system ?? ''}
                        </span>
                        <div className="price">{num(s.price)} aUEC</div>
                      </BuySpot>
                    )
                  })}
                </div>
              ) : null}
            </section>
          </Block>

          {fits.length ? (
            <Block id="fits" label={t('Sur quels véhicules')}>
              <Section
                title={t('Sur quels véhicules')}
                intro={
                  e.kind === 'pod' ? t('Hors véhicule d’origine, la compatibilité est déduite des données du jeu : vérifie en jeu avant d’acheter.') : undefined
                }
                stacked
              >
                <div className="htg-vehicles">
                  {fits.map(({ v, stock }) => {
                    const s = ship(v.slug)
                    const slots = e.kind === 'pod' ? (e.it.vehicles.find((x) => x.slug === v.slug)?.count ?? 0) : 0
                    return (
                      <Link key={v.slug} href={`/ships/${shipUrlSlug(v.slug)}`} className="htg-vehicle is-ok">
                        <span className="htg-vehicle-pic">
                          <Pic src={s ? shipImage(s) : null} alt="" icon="i-ship" width={160} />
                        </span>
                        <span className="htg-vehicle-body">
                          <b>{s?.name ?? v.name}</b>
                          {stock ? <span className="htg-verdict htg-verdict--green">✓ {t('Livrée d’origine')}</span> : null}
                          <span className="muted">
                            {e.kind === 'pod'
                              ? `${nb(slots, 'cuve')} · ${t('{n} de minerai', { n: scuText(slots * e.it.capacity) })}`
                              : v.heads.map((h) => `${nb(h.count, 'tête')} S${h.size}`).join(' + ')}
                            {e.kind !== 'pod' && v.cargo ? ` · ${num(v.cargo, 1)} SCU` : ''}
                          </span>
                          <span className="htg-price">{v.price != null ? `${num(v.price)} aUEC` : t('Pas vendu en jeu')}</span>
                        </span>
                      </Link>
                    )
                  })}
                </div>
                {holds.length && e.kind === 'pod' ? (
                  <div className="mg-holds">
                    {holds.map(({ v, count, stock }) => (
                      <OreHold
                        key={v.slug}
                        scu={e.it.capacity * count}
                        pods={count}
                        model={null}
                        title={v.name}
                        note={stock ? t('livrée d’origine') : t('au lieu de {n} SCU d’origine', { n: num(v.cargo ?? 0, 1) })}
                      />
                    ))}
                  </div>
                ) : null}
                {heads.length ? (
                  <p className="muted mg-heads">
                    {t('Têtes avec emplacement :')}{' '}
                    {heads.map((h, i) => (
                      <span key={h.slug}>
                        {i ? ', ' : ''}
                        <L href={`/mining/gear/${h.slug}`}>{shortGear(h.name)}</L> (S{h.size}, {h.moduleSlots})
                      </span>
                    ))}
                  </p>
                ) : null}
              </Section>
            </Block>
          ) : null}

          {ores.length ? (
            <Block id="ores" label={t('Minerais recommandés')}>
              <Section title={groundOrHand ? t('Ce qu’on mine avec') : t('Recommandé pour')} stacked>
                <div className="mg-ores">
                  {ores.map((o) => (
                    <Link key={o.slug} href={`/minerals/${o.slug}`} className="mg-ore" style={{ '--ore': RARITY_ORE[o.rarity]?.color }}>
                      <OreGem rarity={o.rarity} size={26} />
                      <span>
                        <b>{t(o.name.replace(/\s*\(brut\)$/i, ''))}</b>
                        <small>
                          {t(RARITY_ORE[o.rarity]?.label ?? o.rarity)} · {t('résistance {n} %', { n: Math.round(Math.max(o.resistance, 0) * 100) })}
                        </small>
                      </span>
                    </Link>
                  ))}
                </div>
              </Section>
            </Block>
          ) : null}
          <WikeloTrades href={`/mining/gear/${slug}`} />
        </Zone>
      </>
    </PageLayout>
  )
}
