import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/json-ld'
import Link from '@/components/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { BuySpot } from '@/components/buy-spot'
import { CartAdd } from '@/components/cart-buttons'
import { CompareToggle } from '@/components/compare-buttons'
import { Icon } from '@/components/icon'
import { PartTier, PartTierHero } from '@/components/part-tier'
import { SourceLinks } from '@/components/source-links'
import { uexLink } from '@/lib/source-links'
import { Block, LayoutBar, PageLayout, Zone } from '@/components/page-layout'
import { Pic } from '@/components/pic'
import { WikeloTrades } from '@/components/wikelo-trades'
import { ItemHero } from '@/components/item-hero'
import { RouteAdvice } from '@/components/route-hint'
import { cartOffers, offerAt } from '@/lib/cart/offers'
import type { CartItem } from '@/lib/cart/types'
import { partRef } from '@/lib/compare/score'
import { components, crafting, listedParts, partSlugOf, shipImage } from '@/lib/data'
import { BlueprintCard, craftTime } from '@/components/crafting'
import { blueprintHref, placeRef } from '@/lib/links'
import { pageMeta } from '@/lib/seo'
import { partTierLine } from '@/lib/ships/part-class'
import { partTypeOf as typeOf } from '@/lib/ships/part-type'
import { partKind, partRows, shipsWithPart } from '@/lib/ships/upgrades'
import { itemPriceNote } from '@/lib/quality/price-age'
import { itemKey } from '@/lib/prices/history'
import { PriceChartButton } from '@/components/price-chart-button'
import { nb, num } from '@/lib/ui'
import { shipUrlSlug } from '@/lib/ships/url'
import { initLang } from '@/i18n/server'
import { t } from '@/i18n/runtime'
import { WidePage } from '@/components/wide-switch'
import { Section } from '@/components/section'

// built on first visit, cached until the next deploy or a day passes
export const revalidate = false
export const generateStaticParams = async () => []

type Props = { params: Promise<{ slug: string }> }

const part = (slug: string) => components().components.find((c) => c.slug === slug)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await initLang()
  const c = part((await params).slug)
  if (!c) return { title: t('Composant') }
  const price = c.shops.length ? ' ' + t('En vente dès {price} aUEC.', { price: num(Math.min(...c.shops.map((s) => s.price))) }) : ''
  const type = t(typeOf(c).label).toLowerCase()
  return pageMeta({
    title: t('{name} : {type} {tier}, stats et où l’acheter — Star Citizen', { name: c.name, type, tier: partTierLine(c.size, c.class, c.grade) }),
    description:
      t('{name}, {type} de taille {size} : ses stats, {shops} et les vaisseaux qui l’ont de série.', {
        name: c.name,
        type,
        size: c.size,
        shops: nb(c.shops.length, 'boutique'),
      }) + price,
    path: `/components/${c.slug}`,
    image: c.image,
  })
}

export default async function ComponentPage({ params }: Props) {
  await initLang()
  const slug = (await params).slug
  // copies of a part (same name, size and figures, see data/parts.ts listedParts) share one sheet
  if (partSlugOf(slug) !== slug) permanentRedirect(`/components/${partSlugOf(slug)}`)
  const c = part(slug)
  if (!c) {
    // the game files may size a part differently than the shops ("frost-star-sl-cooler-1" is now S0), so redirect
    const moved = components().components.find((x) => x.slug.replace(/-\d+$/, '') === slug.replace(/-\d+$/, ''))
    if (moved) permanentRedirect(`/components/${moved.slug}`)
    notFound()
  }
  const type = typeOf(c)
  const kind = partKind(c)
  const rows = partRows(c)
  const shops = [...c.shops].sort((a, b) => a.price - b.price)
  const offers = cartOffers(shops.map((s) => ({ place: s.place, system: s.system, price: s.price, shop: s.shop })))
  const cart: CartItem | null = offers.length
    ? { key: `component:${c.slug}`, kind: 'component', name: c.name, href: `/components/${c.slug}`, image: c.image ?? null, offers }
    : null
  const mounted = shipsWithPart(c)
  // the blueprint if craftable, and the same line in other sizes (Deadbolt I to V)
  const craft = crafting()
  const bp = craft.blueprints.find((b) => b.partSlug && partSlugOf(b.partSlug) === c.slug)
  const plan = bp ? `/crafting/${bp.slug}` : blueprintHref(c.name)
  const head = (n: string) => n.split(/[\s"]/)[0].toLowerCase()
  const family = listedParts()
    .filter((x) => x.slug !== c.slug && x.type === c.type && x.maker === c.maker && head(x.name) === head(c.name))
    .sort((x, y) => x.size - y.size || x.name.localeCompare(y.name))
    .slice(0, 12)

  return (
    <PageLayout id="component" label={t('les fiches composant')}>
      <>
        <WidePage />
        <Breadcrumbs
          trail={[
            [t('Composants'), '/components'],
            [c.name, `/components/${c.slug}`],
          ]}
        />
        <Link className="back" href="/components">
          ← {t('Composants')}
        </Link>
        <ItemHero
          edge="var(--blue)"
          image={c.image}
          alt={c.name}
          icon={type.icon}
          plate={`${t(type.label)} S${c.size}`}
          maker={c.maker}
          title={c.name}
          meta={
            <>
              <PartTier cls={c.class} grade={c.grade} big />
              {kind ? <span>{t(kind)}</span> : null}
            </>
          }
          prices={[
            shops.length
              ? {
                  label: t('En boutique dès'),
                  value: num(shops[0].price),
                  unit: 'aUEC',
                  extra: <PriceChartButton kind="item" id={itemKey('component', c.slug)} title={c.name} sub={t('Prix en boutique')} />,
                }
              : { label: t('Prix'), value: <span className="is-none">{t('Pas en boutique')}</span> },
            ...(shops.length ? [{ label: t('Boutiques'), value: shops.length }] : []),
            { label: t('De série sur'), value: mounted.length, unit: mounted.length > 1 ? t('vaisseaux') : t('vaisseau') },
          ]}
          actions={
            <>
              <div role="group" aria-label={t('Suivre cet objet')}>
                <CompareToggle cref={partRef({ slug: c.slug, name: c.name, image: c.image ?? null }, c.type)} />
              </div>
              {plan ? (
                <div role="group" aria-label={t('Aller plus loin')}>
                  <Link href={plan} className="shx-act">
                    <Icon name="i-wrench" size={16} /> {t('Plan de fabrication')}
                  </Link>
                </div>
              ) : null}
            </>
          }
          fine={
            <>
              {c.type === 'shield' || c.type === 'gun' || c.type === 'missile' ? (
                <Link className="shx-guide" href="/guides/armor">
                  {t('Comprendre le blindage')} →
                </Link>
              ) : (
                <Link className="shx-guide" href="/guides/emissions">
                  {t('Comprendre les signatures')} →
                </Link>
              )}
              <SourceLinks links={[uexLink('items', c.name, `part-${c.slug}`, t('Prix relevés par les joueurs'))]} />
              <LayoutBar inline />
            </>
          }
        />
        <LayoutBar />
        <Zone id="body">
          {c.class || c.grade ? (
            <Block id="tier" label={t('Classe et grade')}>
              <PartTierHero cls={c.class} grade={c.grade} />
            </Block>
          ) : null}

          {rows.length ? (
            <Block id="stats" label={t('Ses chiffres')}>
              <Section title={t('Ses chiffres')}>
                <div className="mg-stats panel">
                  {rows.map(([k, v]) => (
                    <div key={k} className="mg-stat">
                      <span className="mg-stat-label">{t(k)}</span>
                      <b className="mg-stat-val">{v}</b>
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
                    const place = placeRef(s.place, s.system)
                    return (
                      <BuySpot key={`${s.shop}|${s.place}`} item={cart} offer={cart ? offerAt(cart.offers, s.place, s.system) : null} href={place?.href}>
                        <b>{place?.name ?? s.place}</b>
                        <span>{[s.moon ?? s.planet, s.system].filter(Boolean).join(' · ')}</span>
                        <div className="price" title={itemPriceNote(s.seen) ?? undefined}>
                          {num(s.price)} aUEC{itemPriceNote(s.seen) ? <small className="price-old">{t('prix à vérifier')}</small> : null}
                        </div>
                      </BuySpot>
                    )
                  })}
                </div>
              ) : null}
            </section>
          </Block>

          {mounted.length ? (
            <Block id="stock" label={t('De série sur')}>
              <Section
                title={t('De série sur')}
                intro={
                  c.type === 'missile'
                    ? t('Il se charge sur tout lanceur de taille {size}.', { size: c.size })
                    : t('Il se monte sur tout emplacement {type} de taille {size}.', { type: t(type.label).toLowerCase(), size: c.size })
                }
              >
                <div className="htg-vehicles">
                  {mounted.slice(0, 48).map(({ ship, count }) => (
                    <Link key={ship.slug} href={`/ships/${shipUrlSlug(ship.slug)}`} className="htg-vehicle is-ok">
                      <span className="htg-vehicle-pic">
                        <Pic src={shipImage(ship)} alt="" icon="i-ship" width={160} />
                      </span>
                      <span className="htg-vehicle-body">
                        <b>{ship.name}</b>
                        <span className="muted">{count > 1 ? t('{count} montés', { count }) : t('1 monté')}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </Section>
            </Block>
          ) : null}
          {bp ? (
            <Block id="craft" label={t('Le fabriquer')}>
              <Section
                title={t('Le fabriquer')}
                intro={t('Son plan se fabrique en {time} : où l’obtenir, les matériaux et la qualité selon ce que tu y mets.', { time: craftTime(bp.seconds) })}
                aside={
                  <Link className="link-more" href={`/crafting/${bp.slug}`}>
                    {t('Voir le plan →')}
                  </Link>
                }
              >
                <div className="grid bp-grid">
                  <BlueprintCard b={bp} materials={new Map(craft.materials.map((m) => [m.slug, m]))} />
                </div>
              </Section>
            </Block>
          ) : null}

          {family.length ? (
            <Block id="family" label={t('La même gamme')}>
              <Section title={t('La même gamme')} intro={t('Le même modèle dans les autres tailles.')}>
                <div className="htg-vehicles">
                  {family.map((x) => (
                    <Link key={x.slug} href={`/components/${x.slug}`} className="htg-vehicle is-ok">
                      <span className="htg-vehicle-pic">
                        <Pic src={x.image ?? null} alt="" icon={typeOf(x).icon} width={160} />
                      </span>
                      <span className="htg-vehicle-body">
                        <b>{x.name}</b>
                        <span className="muted">
                          {[
                            `S${x.size}`,
                            x.shops.length ? t('dès {price} aUEC', { price: num(Math.min(...x.shops.map((s) => s.price))) }) : t('Pas en boutique'),
                          ].join(' · ')}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              </Section>
            </Block>
          ) : null}
          <WikeloTrades href={`/components/${c.slug}`} />
        </Zone>
      </>
    </PageLayout>
  )
}
